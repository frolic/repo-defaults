/**
 * A drift report for an Alchemy stage. `alchemy drift` without a terminal prints only the names of
 * the resources that changed since the last deploy. This report prints each attribute that
 * differs, with its value from the last deploy and its value now. Each line says whether the stack
 * declares the attribute, matched by name, because `alchemy deploy --detect-drift` puts back only
 * declared attributes.
 *
 * Nothing is repaired. A value that could be a secret is printed as `[redacted]`: an Effect
 * `Redacted` value, an attribute whose name looks like a credential, and each value of a secret
 * resource.
 *
 * Written against alchemy 2.0.0-beta.87. It reads `Alchemist.Drift.scan` and the plan nodes in its
 * `native` field, which are beta internals and may change in a later beta.
 */
import * as Alchemist from 'alchemy/Alchemist';
import * as Effect from 'effect/Effect';
import * as Redacted from 'effect/Redacted';

/** The exit code of `alchemy drift` when drift is found. */
export const EXIT_DRIFT_DETECTED = 2;

/** Cloudflare changes these timestamps when no one has edited anything, so they are skipped. */
export const cloudflareTimestamps: readonly string[] = ['created', 'modified'];

const MAX_VALUE_LENGTH = 200;
const REDACTED = '[redacted]';
const secretKey = /secret|token|password|passphrase|credential|private|api.?key|master.?key/i;

/** One attribute that differs, at a path such as `rules[0].action`. */
export type Difference = { path: string; expected: unknown; actual: unknown };

/** The fields of `Alchemist.Drift.scan`'s result that the report reads. */
export type Scan = {
  readonly resources: readonly {
    readonly fqn: string;
    readonly logicalId: string;
    readonly resourceType: string;
    readonly status: string;
    readonly reason?: string | undefined;
  }[];
  readonly native: { readonly resources: Readonly<Record<string, unknown>> };
};

export type ReportOptions = {
  /** The stage name, for the report's first line. */
  readonly stage: string;
  /** Top-level attribute names to skip, such as a provider's own timestamps. */
  readonly ignore?: readonly string[] | undefined;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isSecretResource = (resourceType: string) => /secret/i.test(resourceType);

/** Replaces each value that could be a secret with `[redacted]`. */
export const redact = (value: unknown, key = ''): unknown => {
  if (Redacted.isRedacted(value) || secretKey.test(key)) {
    return REDACTED;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, key));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([childKey, child]) => [childKey, redact(child, childKey)]),
    );
  }
  return value;
};

/** Lists each leaf that differs between two values, sorted by key. */
export const differences = (expected: unknown, actual: unknown, path = ''): Difference[] => {
  if (Array.isArray(expected) && Array.isArray(actual)) {
    const length = Math.max(expected.length, actual.length);
    return Array.from({ length }, (_, index) =>
      differences(expected[index], actual[index], `${path}[${index}]`),
    ).flat();
  }
  if (isRecord(expected) && isRecord(actual)) {
    const keys = [...new Set([...Object.keys(expected), ...Object.keys(actual)])].toSorted();
    return keys.flatMap((key) =>
      differences(expected[key], actual[key], path === '' ? key : `${path}.${key}`),
    );
  }
  if (JSON.stringify(expected) === JSON.stringify(actual)) {
    return [];
  }
  return [{ path: path === '' ? '(value)' : path, expected, actual }];
};

const format = (value: unknown) => {
  const text = value === undefined ? '(none)' : JSON.stringify(value);
  return text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH)}…` : text;
};

const topLevelKey = (path: string) => path.split(/[.[]/)[0] ?? path;

const isDeclared = (props: unknown, path: string) =>
  isRecord(props) && props[topLevelKey(path)] !== undefined;

type DriftNode = {
  readonly drift: { readonly expected: unknown; readonly actual: unknown };
  readonly props?: unknown;
};

const describe = (node: DriftNode, resourceType: string, ignore: ReadonlySet<string>) =>
  differences(redact(node.drift.expected), redact(node.drift.actual))
    .filter(({ path }) => !ignore.has(topLevelKey(path)))
    .map(({ path, expected, actual }) => {
      const change = isSecretResource(resourceType)
        ? `changed (${REDACTED})`
        : `deployed ${format(expected)}, now ${format(actual)}`;
      const effect = isDeclared(node.props, path)
        ? 'declared in code, the deploy puts it back'
        : 'not declared in code, the deploy leaves it';
      return `  ${path}: ${change} (${effect})`;
    });

const hasDrift = (node: unknown): node is DriftNode =>
  isRecord(node) && isRecord(node['drift']) && 'expected' in node['drift'];

/**
 * Turns a scan into the lines to print, with `drifted: true` when drift is found. A resource whose
 * only differences are in `ignore` counts as no drift.
 */
export const report = (scan: Scan, options: ReportOptions) => {
  const ignore = new Set(options.ignore ?? cloudflareTimestamps);
  const lines = scan.resources
    .filter((resource) => resource.status === 'skipped')
    .map((resource) => `skipped ${resource.logicalId}: ${resource.reason ?? 'no reason given'}`);
  const reports: string[][] = [];
  for (const resource of scan.resources) {
    const heading = `${resource.logicalId} (${resource.resourceType})`;
    if (resource.status === 'missing') {
      reports.push([heading, '  missing, the deploy creates it again']);
      continue;
    }
    if (resource.status !== 'drifted') {
      continue;
    }
    const node = scan.native.resources[resource.fqn];
    if (!hasDrift(node)) {
      reports.push([heading, '  no attribute details']);
      continue;
    }
    const found = describe(node, resource.resourceType, ignore);
    if (found.length > 0) {
      reports.push([heading, ...found]);
    }
  }
  if (reports.length === 0) {
    lines.push(`No drift in ${options.stage}.`);
    return { drifted: false, lines };
  }
  lines.push(
    reports.length === 1
      ? `1 resource in ${options.stage} differs from the last deploy:`
      : `${reports.length} resources in ${options.stage} differ from the last deploy:`,
  );
  for (const resourceLines of reports) {
    lines.push('', ...resourceLines);
  }
  return { drifted: true, lines };
};

export type LogDriftOptions = ReportOptions & {
  /** The stack's entry file. Defaults to `alchemy.run.ts`. */
  readonly stack?: string | undefined;
};

/**
 * Scans a stage and prints the report. When drift is found, the process exit code is set to 2, as
 * with `alchemy drift`. Run it with a TypeScript loader such as tsx, because the stack file is
 * loaded with a plain `import()`.
 */
export const logDrift = async (options: LogDriftOptions) => {
  const program = Effect.gen(function* () {
    const stack = yield* Alchemist.importStack(options.stack ?? 'alchemy.run.ts');
    return yield* Alchemist.Drift.scan({ stack, stage: options.stage });
  });
  const scan = await Effect.runPromise(
    program.pipe(Effect.provide(Alchemist.layer()), Effect.scoped),
  );
  const { drifted, lines } = report(scan, options);
  // oxlint-disable-next-line no-console -- printing the report is this function's job.
  console.log(lines.join('\n'));
  if (drifted) {
    process.exitCode = EXIT_DRIFT_DETECTED;
  }
};
