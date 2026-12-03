import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vite-plus/test';
import { analyse, type Rules } from '../skills/writing-standards/linter/lint.ts';

const linter = join(import.meta.dirname, '../skills/writing-standards/linter');
const rules = JSON.parse(readFileSync(join(linter, 'rules.json'), 'utf8')) as Rules;
const flagIds = (text: string) => analyse(text, rules).flags.map((flag) => flag.split(' ')[0]!);

type Example = {
  text: string;
  expect: 'pass' | 'fail';
  // Rule ids that must flag the sentence, such as ["S2", "S7"].
  rules?: string[] | undefined;
  source: string;
  note?: string | undefined;
  // Why the linter gets this sentence wrong today. The tests leave the example out until a fix.
  todo?: string | undefined;
};

const examples = (
  JSON.parse(readFileSync(join(linter, 'examples.json'), 'utf8')) as Example[]
).filter((example) => example.todo === undefined);

test.each(examples.filter((example) => example.expect === 'pass'))('pass: $text', ({ text }) => {
  expect(flagIds(text)).toEqual([]);
});

test.each(examples.filter((example) => example.expect === 'fail'))(
  'fail: $text',
  ({ text, rules = [] }) => {
    const flags = flagIds(text);
    expect(flags.length).toBeGreaterThan(0);
    expect(flags).toEqual(expect.arrayContaining(rules));
  },
);

// A rule fitted to one example sentence won't separate the two samples, so every per-sentence
// rule has to flag agent sentences at least twice as often as human sentences.
const rates = (name: string) => {
  const sentences = readFileSync(join(linter, `corpus/${name}.txt`), 'utf8')
    .trim()
    .split('\n');
  const count = new Map<string, number>();
  for (const sentence of sentences) {
    for (const id of flagIds(sentence)) {
      count.set(id, (count.get(id) ?? 0) + 1);
    }
  }
  return (id: string) => (100 * (count.get(id) ?? 0)) / sentences.length;
};
const human = rates('human');
const agent = rates('agent');

test.each(['S1', 'S2', 'S3', 'S5', 'S7', 'H3', 'H4'])(
  '%s flags agent sentences twice as often as human sentences',
  (id) => {
    expect(agent(id)).toBeGreaterThanOrEqual(2 * human(id));
  },
);

// A host repo links the skill folder, so the CLI must run when Node is given the link's path.
test('lint.mjs prints a score when run through a symlink', () => {
  const folder = mkdtempSync(join(tmpdir(), 'writing-standards-'));
  symlinkSync(linter, join(folder, 'linter'));
  const output = execFileSync(process.execPath, [join(folder, 'linter', 'lint.mjs'), '-'], {
    input: 'Storage keeps each object once.\n',
    encoding: 'utf8',
  });
  expect(output).toContain('score');
});

// The skill runs the bundled lint.mjs, so it has to match lint.ts.
test('lint.mjs matches a fresh build of lint.ts', () => {
  const out = mkdtempSync(join(tmpdir(), 'lint-'));
  execFileSync(
    process.execPath,
    [
      join(import.meta.dirname, '../node_modules/vite-plus/bin/vp'),
      'pack',
      join(linter, 'lint.ts'),
      '--no-config',
      '--no-dts',
      '--minify',
      '--logLevel',
      'error',
      '-d',
      out,
    ],
    { stdio: 'pipe' },
  );
  expect(readFileSync(join(out, 'lint.mjs'), 'utf8')).toBe(
    readFileSync(join(linter, 'lint.mjs'), 'utf8'),
  );
}, 60_000);
