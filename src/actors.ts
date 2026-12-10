import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const people = [
  'i',
  'you',
  'we',
  'they',
  'he',
  'she',
  'who',
  'whoever',
  'anyone',
  'someone',
  'everyone',
  'nobody',
  'person',
  'people',
  'user',
  'developer',
  'reviewer',
  'author',
  'maintainer',
  'contributor',
  'team',
  'friend',
  'attacker',
  'admin',
  'agent',
];

const optOut = /(?:<!--|\/\/|\/\*) *actor-ok: *[^\s>-]/;

const spacy = 'spacy==3.8.18';
const model =
  'https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl';
// One virtual environment per spaCy version, shared by every repo and clone on the machine.
const environment = join(
  process.env['XDG_CACHE_HOME'] ?? join(homedir(), '.cache'),
  'repo-defaults',
  'spacy-3.8.18',
);
const environmentPython = join(environment, 'bin', 'python3');

const install = [
  'The actor check needs Python 3 with spaCy and its English model. Install them with:',
  `  python3 -m pip install ${spacy} ${model}`,
  'or point the PYTHON environment variable at a Python that has them. When PYTHON is not set,',
  `they are installed in ${environment} on the first run, which needs python3 and the network.`,
].join('\n');

/**
 * Returns the sentences in `files` where a thing is the subject of an action, and the sentences
 * with too many subordinate clauses. An action is any verb that isn't a copula:
 * "The host holds data" and "The page is read by a query" are findings, and "A page is 4 KiB",
 * "Data is stored on the host", and "The record is written by a user" are not. There are three
 * rules:
 *
 * - `made-up-actor`: the subject isn't a person, as in "Storage keeps it sealed", or a thing is
 *   named after "by" in a passive, as in "The page is read by a query".
 * - `vague-subject`: the subject is "it", "this", "that", or "which", as in "It sends the write".
 * - `stacked-clauses`: a sentence with more than `maxClauses` subordinate clauses. A relative
 *   clause, an adverbial clause, a complement clause, and a clause after "to" each count as one.
 *   You get one finding for the sentence, on the line of its first word, with the count in
 *   `clauses`.
 *
 * A person is a pronoun such as "you", a word in `people`, a name that spaCy tags as a person or
 * as a company, or a clause such as "whoever runs the host". A bare singular noun after "by", as
 * in "sorted by key", is read as a manner, and isn't flagged.
 *
 * Each sentence is parsed with spaCy in `actors.py`. The findings of each paragraph are kept in
 * `node_modules/.cache/repo-defaults/actors.json` under `root`, so the next run parses only the
 * paragraphs that changed, and needs no spaCy when none did. To choose the Python, set `PYTHON`.
 * Otherwise `python3` is used. When `python3` can't load spaCy, pinned versions of spaCy and its
 * `en_core_web_sm` model are installed once, in about 10 s, in a virtual environment in
 * `~/.cache/repo-defaults`. An `Error`
 * with the install commands is thrown when that install fails.
 *
 * In Markdown, fenced code, headings, quotes, and the project lead's prose between human markers
 * are skipped. Each list item and each table cell is read on its own, so a list item is never
 * read as part of the next one. In a JavaScript or TypeScript file, each comment is read without
 * its `@example` and without the name after a tag such as `@param`. Each string literal of four
 * words or more is read too, except code and import paths. To keep a flagged line, put
 * `<!-- actor-ok: reason -->` on it or on the line before. In code, write `// actor-ok: reason`
 * there instead.
 *
 * @example
 * const findings = checkActors([join(root, 'README.md')], { root, people: ['signer'] });
 */
export function checkActors(
  files: readonly string[],
  options: checkActors.Options,
): checkActors.Finding[] {
  const { root, maxClauses = 3, skip = {} } = options;
  const texts = files.map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  const input = JSON.stringify({
    files: texts,
    people: [...people, ...(options.people ?? [])],
    maxClauses,
    cache: join(root, 'node_modules', '.cache', 'repo-defaults', 'actors.json'),
  });
  const result = parseWithSpacy(input);
  if (isMissingSpacy(result)) {
    throw new Error(install, { cause: result.error ?? result.stderr });
  }
  if (result.status !== 0) {
    throw new Error(`actors.py failed:\n${result.stderr}`);
  }
  const lines = new Map(texts.map(({ path, text }) => [path, text.split('\n')]));
  return parse(result.stdout).flatMap((finding) => {
    const source = lines.get(finding.path) ?? [];
    const kept = [source[finding.line - 1], source[finding.line - 2]].some(
      (line) => line !== undefined && optOut.test(line),
    );
    if (kept || (skip[finding.rule] ?? []).includes(finding.path)) {
      return [];
    }
    finding.path = relative(root, finding.path);
    return [finding];
  });
}

function parseWithSpacy(input: string): SpawnSyncReturns<string> {
  const chosen = process.env['PYTHON'];
  if (chosen !== undefined) {
    return runScript(chosen, input);
  }
  if (existsSync(environmentPython)) {
    return runScript(environmentPython, input);
  }
  const result = runScript('python3', input);
  if (!isMissingSpacy(result) || !installSpacy()) {
    return result;
  }
  return runScript(environmentPython, input);
}

function runScript(python: string, input: string): SpawnSyncReturns<string> {
  const script = fileURLToPath(new URL('../src/actors.py', import.meta.url));
  return spawnSync(python, [script], { input, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
}

// actors.py exits with 3 when spaCy is missing and with 4 when its model is.
function isMissingSpacy(result: SpawnSyncReturns<string>): boolean {
  return result.error !== undefined || result.status === 3 || result.status === 4;
}

function installSpacy(): boolean {
  process.stderr.write(`Installing spaCy for the actor check in ${environment}, once.\n`);
  const steps = [
    ['python3', ['-m', 'venv', environment]],
    [
      environmentPython,
      ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', spacy, model],
    ],
  ] as const;
  for (const [command, args] of steps) {
    const step = spawnSync(command, args, { stdio: ['ignore', 'ignore', 'inherit'] });
    if (step.error !== undefined || step.status !== 0) {
      rmSync(environment, { recursive: true, force: true });
      return false;
    }
  }
  return true;
}

function parse(stdout: string): checkActors.Finding[] {
  return JSON.parse(stdout);
}

export declare namespace checkActors {
  /** The sentence shape that a finding breaks. */
  type Rule = Finding['rule'];

  /**
   * A flagged sentence in a file. Its `path` is relative to `root`. Its `line` is the line of the
   * verb, or of the first word for `stacked-clauses`.
   */
  type Finding = {
    path: string;
    line: number;
    text: string;
  } & (
    | { rule: 'made-up-actor' | 'vague-subject'; verb: string; subject: string }
    | { rule: 'stacked-clauses'; clauses: number }
  );

  type Options = {
    /** The directory that each `Finding.path` is relative to. */
    root: string;
    /**
     * Nouns for people to add to the defaults, in singular form. The defaults are pronouns and
     * generic words such as `user` and `reviewer`. Add the roles your docs use, such as `owner`
     * or `signer`. You can't use WordNet in place of this list, because "host", "server",
     * "client", and "browser" are filed under person in WordNet.
     */
    people?: readonly string[] | undefined;
    /**
     * The most subordinate clauses that are allowed in one sentence. The default is 3.
     */
    maxClauses?: number | undefined;
    /** Absolute paths of files to leave out of each rule. */
    skip?: Partial<Record<Rule, readonly string[]>> | undefined;
  };
}
