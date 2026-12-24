import * as Redacted from 'effect/Redacted';
import { expect, test } from 'vite-plus/test';
import { differences, redact, report, type Scan } from '../src/drift.ts';

const scanOf = (
  resource: {
    logicalId: string;
    resourceType: string;
    status: string;
    reason?: string | undefined;
  },
  node?: unknown,
): Scan => ({
  resources: [{ fqn: `stack/${resource.logicalId}`, ...resource }],
  native: { resources: node === undefined ? {} : { [`stack/${resource.logicalId}`]: node } },
});

test('differences lists each differing leaf by path', () => {
  expect(
    differences({ a: 1, b: { c: [1, 2] }, d: 'same' }, { a: 2, b: { c: [1, 3, 4] }, d: 'same' }),
  ).toEqual([
    { path: 'a', expected: 1, actual: 2 },
    { path: 'b.c[1]', expected: 2, actual: 3 },
    { path: 'b.c[2]', expected: undefined, actual: 4 },
  ]);
});

test('redact hides Redacted values and keys that look like credentials', () => {
  expect(
    redact({ name: 'x', apiKey: 'k', nested: { token: 't', ok: 1 }, value: Redacted.make('s') }),
  ).toEqual({
    name: 'x',
    apiKey: '[redacted]',
    nested: { token: '[redacted]', ok: 1 },
    value: '[redacted]',
  });
});

test('report marks declared and undeclared attributes, and skips the timestamps', () => {
  const scan = scanOf(
    { logicalId: 'https', resourceType: 'Cloudflare.Zone.Setting', status: 'drifted' },
    {
      props: { value: 'on' },
      drift: {
        expected: { value: 'on', retention: 7, modified: '2026-01-01' },
        actual: { value: 'off', retention: 3, modified: '2026-02-01' },
      },
    },
  );
  expect(report(scan, { stage: 'prod' })).toEqual({
    drifted: true,
    lines: [
      '1 resource in prod differs from the last deploy:',
      '',
      'https (Cloudflare.Zone.Setting)',
      '  retention: deployed 7, now 3 (not declared in code, the deploy leaves it)',
      '  value: deployed "on", now "off" (declared in code, the deploy puts it back)',
    ],
  });
});

test('report counts a resource whose only differences are ignored as no drift', () => {
  const scan = scanOf(
    { logicalId: 'queue', resourceType: 'Cloudflare.Queue', status: 'drifted' },
    { props: {}, drift: { expected: { created: 'a' }, actual: { created: 'b' } } },
  );
  expect(report(scan, { stage: 'prod' })).toEqual({ drifted: false, lines: ['No drift in prod.'] });
  expect(report(scan, { stage: 'prod', ignore: [] }).drifted).toBe(true);
});

test('report hides every value of a secret resource', () => {
  const scan = scanOf(
    { logicalId: 'key', resourceType: 'Cloudflare.SecretsStore.Secret', status: 'drifted' },
    { props: { name: 'key' }, drift: { expected: { name: 'a' }, actual: { name: 'b' } } },
  );
  expect(report(scan, { stage: 'dev' }).lines).toContain(
    '  name: changed ([redacted]) (declared in code, the deploy puts it back)',
  );
});

test('report lists missing and skipped resources', () => {
  const missing = scanOf({ logicalId: 'db', resourceType: 'Cloudflare.D1', status: 'missing' });
  expect(report(missing, { stage: 'prod' }).lines).toContain(
    '  missing, the deploy creates it again',
  );
  const skipped = scanOf({
    logicalId: 'mail',
    resourceType: 'Cloudflare.Email',
    status: 'skipped',
    reason: 'no read API',
  });
  expect(report(skipped, { stage: 'prod' }).lines[0]).toBe('skipped mail: no read API');
});
