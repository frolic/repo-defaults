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
];

const verbs = [
  'be',
  'have',
  'hold',
  'contain',
  'store',
  'send',
  'return',
  'run',
  'commit',
  'sign',
  'encrypt',
  'decrypt',
  'seal',
  'fail',
  'throw',
  'emit',
  'call',
  'write',
  'cost',
  'take',
  'match',
  'equal',
  'pass',
  'start',
  'end',
  'stop',
  'use',
  'include',
  'download',
  'upload',
  'fetch',
  'receive',
];

const optOut = /<!-- actor-ok: *\S[^>]*-->/;

const install = [
  'The actor check needs Python 3 with spaCy and its English model. Install them with:',
  '  python3 -m pip install spacy',
  '  python3 -m spacy download en_core_web_sm',
  'or point the PYTHON environment variable at a virtual environment that has them.',
].join('\n');

/**
 * Returns the sentences in `files` that hide who acts. There are three rules:
 *
 * - `made-up-actor`: a thing does what a person does, as in "Storage can't read it".
 * - `agentless-passive`: a passive names no one, as in "The data is downloaded".
 * - `vague-subject`: "it", "this", "that", or "which" does what a person does.
 *
 * It parses each sentence with spaCy in `actors.py`. Set `PYTHON` to pick the Python; the default
 * is `python3`. It throws an `Error` with the install commands when Python, spaCy, or the
 * `en_core_web_sm` model is missing.
 *
 * It skips fenced code, headings, quotes, and the project lead's prose between human markers. It
 * reads each table cell as a sentence. To keep a flagged line, put `<!-- actor-ok: reason -->` on
 * it or on the line before.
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
    verbs: [...verbs, ...(options.verbs ?? [])],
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
  type Rule = 'made-up-actor' | 'agentless-passive' | 'vague-subject';

  /**
   * A sentence that hides who acts. `path` is relative to `root`, `line` is the source line of
   * the verb, and `subject` is the subject's words, or `null` for a passive with no subject.
   */
  type Finding = {
    path: string;
    line: number;
    rule: Rule;
    text: string;
    verb: string;
    subject: string | null;
  };

  type Options = {
    /** The directory that each `Finding.path` is relative to. */
    root: string;
    /** Nouns for people to add to the defaults, such as `committer` or `owner`, in singular form. */
    people?: readonly string[] | undefined;
    /** Verbs a thing may do, to add to the defaults, such as `store` or `send`, as lemmas. */
    verbs?: readonly string[] | undefined;
    /** Absolute paths of files to leave out of each rule. */
    skip?: Partial<Record<Rule, readonly string[]>> | undefined;
  };
}
