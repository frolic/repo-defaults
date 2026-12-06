import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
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
  'owner',
  'member',
  'user',
  'reader',
  'writer',
  'author',
  'maintainer',
  'lead',
  'developer',
  'operator',
  'reviewer',
  'contributor',
  'committer',
  'admin',
  'attacker',
  'sender',
  'team',
  'agent',
  'joiner',
];

const optOut = /<!-- actor-ok: *\S[^>]*-->/;

const install = [
  'The actor check needs Python 3 with spaCy and its English model. Install them with:',
  '  python3 -m pip install spacy',
  '  python3 -m spacy download en_core_web_sm',
  'or point the PYTHON environment variable at a virtual environment that has them.',
].join('\n');

/**
 * Returns the sentences in `files` where a thing is the subject of an action. An action is any
 * active verb that isn't a copula: "The host holds data" is a finding, and "A page is 4 KiB" and
 * "Data is stored on the host" are not. There are two rules:
 *
 * - `made-up-actor`: the subject isn't a person, as in "Storage keeps it sealed".
 * - `vague-subject`: the subject is "it", "this", "that", or "which", as in "It sends the write".
 *
 * A person is a pronoun such as "you", a word in `people`, a name that spaCy tags as a person or
 * as a company, or a clause such as "whoever runs the host".
 *
 * Each sentence is parsed with spaCy in `actors.py`. To choose the Python, set `PYTHON`; the
 * default is `python3`. An `Error` with the install commands is thrown when Python, spaCy, or the
 * `en_core_web_sm` model is missing.
 *
 * Fenced code, headings, quotes, and the project lead's prose between human markers are skipped,
 * and each table cell is read as a sentence. To keep a flagged line, put
 * `<!-- actor-ok: reason -->` on it or on the line before.
 *
 * @example
 * const findings = checkActors([join(root, 'README.md')], { root, people: ['committer'] });
 */
export function checkActors(
  files: readonly string[],
  options: checkActors.Options,
): checkActors.Finding[] {
  const { root, skip = {} } = options;
  const texts = files.map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  const input = JSON.stringify({
    files: texts,
    people: [...people, ...(options.people ?? [])],
  });
  const script = fileURLToPath(new URL('../src/actors.py', import.meta.url));
  const result = spawnSync(process.env['PYTHON'] ?? 'python3', [script], {
    input,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error !== undefined || result.status === 3 || result.status === 4) {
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

function parse(stdout: string): checkActors.Finding[] {
  return JSON.parse(stdout);
}

export declare namespace checkActors {
  /** The sentence shape that a finding breaks. */
  type Rule = 'made-up-actor' | 'vague-subject';

  /**
   * A sentence where a thing is the subject of an action. `path` is relative to `root`, `line` is
   * the source line of the verb, and `subject` is the subject's words.
   */
  type Finding = {
    path: string;
    line: number;
    rule: Rule;
    text: string;
    verb: string;
    subject: string;
  };

  type Options = {
    /** The directory that each `Finding.path` is relative to. */
    root: string;
    /** Nouns for people to add to the defaults, such as `committer` or `owner`, in singular form. */
    people?: readonly string[] | undefined;
    /** Absolute paths of files to leave out of each rule. */
    skip?: Partial<Record<Rule, readonly string[]>> | undefined;
  };
}
