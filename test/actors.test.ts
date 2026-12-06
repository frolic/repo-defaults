import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vite-plus/test';
import { checkActors } from '../src/actors.ts';

const dir = mkdtempSync(join(tmpdir(), 'actors-'));

const check = (text: string) => {
  const path = join(dir, 'doc.md');
  writeFileSync(path, text);
  return checkActors([path], { root: dir });
};

// Each sentence is its own paragraph, so sentence `index` sits on line `2 * index + 1`, and one
// Python run checks them all.
const failing = [
  ['The host holds data.', 'made-up-actor', ['holds']],
  ['Storage keeps it sealed and can’t read it.', 'made-up-actor', ['keeps', 'read']],
  ['A device fetches only what its views need.', 'made-up-actor', ['fetches', 'need']],
  [
    'When you open a view, your device downloads only that view’s data.',
    'made-up-actor',
    ['downloads'],
  ],
  ['The circle’s program checks it.', 'made-up-actor', ['checks']],
  ['Architecture shows what each imports.', 'made-up-actor', ['shows']],
  ['It sends the write again.', 'vague-subject', ['sends']],
] as const;

test('each thing that is the subject of an action fails with its rule', () => {
  const findings = check(failing.map(([sentence]) => `${sentence}\n`).join('\n'));
  failing.forEach(([, rule, verbs], index) => {
    for (const verb of verbs) {
      expect(findings).toContainEqual(expect.objectContaining({ line: 2 * index + 1, rule, verb }));
    }
  });
});

test('a person as the subject, a passive, and a copula pass', () => {
  const passing = [
    'Data is stored on the host.',
    'You download only the data for a view.',
    'Whoever runs the host can’t read it.',
    'Cloudflare creates the bucket.',
    'A page is 4 KiB.',
    'You keep your app’s data in folders on the host.',
    'A committer runs the program on each write.',
    'An agent opens the pull request, and a joiner sends a request.',
  ];
  expect(check(passing.map((sentence) => `${sentence}\n`).join('\n'))).toEqual([]);
});

test('a finding gives the source line, past code, quotes, headings, and human prose', () => {
  const text = [
    '# Storage learns nothing',
    '',
    '```ts',
    '// The server refuses it.',
    '```',
    '',
    'You can quote "the server refuses" as an example.',
    '<!-- human -->The server refuses it.<!-- /human -->',
    '',
    '| Cell | The test proves it. |',
    '| ---- | ------------------- |',
    '',
    'You read this paragraph on two lines, and on the',
    'second line the server refuses it.',
    '',
  ].join('\n');
  expect(check(text)).toEqual([
    expect.objectContaining({ line: 10, rule: 'made-up-actor', verb: 'proves' }),
    expect.objectContaining({ line: 14, rule: 'made-up-actor', verb: 'refuses' }),
  ]);
});

test('a line opts out with a reason on it or on the line before', () => {
  const text = [
    'The server refuses it. <!-- actor-ok: the server is the subject of the test -->',
    '',
    '<!-- actor-ok: quoting the error the server writes -->',
    'The server refuses it.',
    '',
    'The server refuses it. <!-- actor-ok: -->',
    '',
  ].join('\n');
  expect(check(text)).toEqual([expect.objectContaining({ line: 6, verb: 'refuses' })]);
});

test('without Python, the check throws with the install commands', () => {
  const python = process.env['PYTHON'];
  process.env['PYTHON'] = join(dir, 'no-python');
  try {
    expect(() => check('The server refuses it.\n')).toThrow(
      /python3 -m pip install spacy\n {2}python3 -m spacy download en_core_web_sm/,
    );
  } finally {
    if (python === undefined) {
      delete process.env['PYTHON'];
    } else {
      process.env['PYTHON'] = python;
    }
  }
});
