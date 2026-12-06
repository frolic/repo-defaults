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
  'author',
  'maintainer',
  'lead',
  'developer',
  'reviewer',
  'contributor',
  'admin',
  'attacker',
  'team',
  'agent',
  'joiner',
];

const optOut = /(?:<!--|\/\/|\/\*) *actor-ok: *[^\s>-]/;

const install = [
  'The actor check needs Python 3 with spaCy and its English model. Install them with:',
  '  python3 -m pip install spacy',
  '  python3 -m spacy download en_core_web_sm',
  'or point the PYTHON environment variable at a virtual environment that has them.',
].join('\n');

/**
 * Returns the sentences in `files` where a thing is the subject of an action. An action is any
 * verb that isn't a copula: "The host holds data" and "The page is read by a query" are findings,
 * and "A page is 4 KiB", "Data is stored on the host", and "The record is written by an owner"
 * are not. There are two rules:
 *
 * - `made-up-actor`: the subject isn't a person, as in "Storage keeps it sealed", or a thing is
 *   named after "by" in a passive, as in "The page is read by a query".
 * - `vague-subject`: the subject is "it", "this", "that", or "which", as in "It sends the write".
 *
 * A person is a pronoun such as "you", a word in `people`, a name that spaCy tags as a person or
 * as a company, or a clause such as "whoever runs the host". A bare singular noun after "by", as
 * in "sorted by key", is read as a manner, and isn't flagged.
 *
 * Each sentence is parsed with spaCy in `actors.py`. To choose the Python, set `PYTHON`; the
 * default is `python3`. An `Error` with the install commands is thrown when Python, spaCy, or the
 * `en_core_web_sm` model is missing.
 *
 * In Markdown, fenced code, headings, quotes, and the project lead's prose between human markers
 * are skipped, and each table cell is read as a sentence. In a JavaScript or TypeScript file,
 * each comment is read without its `@example` and without the name after a tag such as `@param`.
 * Each string literal of four words or more is read too, except code and import paths. To keep a
 * flagged line, put `<!-- actor-ok: reason -->` on it or on the line before. In code, write
 * `// actor-ok: reason` there instead.
 *
 * @example
 * const findings = checkActors([join(root, 'README.md')], { root, people: ['signer'] });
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
    /** Nouns for people to add to the defaults, such as `signer`, in singular form. */
    people?: readonly string[] | undefined;
    /** Absolute paths of files to leave out of each rule. */
    skip?: Partial<Record<Rule, readonly string[]>> | undefined;
  };
}
