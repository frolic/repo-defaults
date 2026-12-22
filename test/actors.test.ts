import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vite-plus/test';
import { checkActors } from '../src/actors.ts';

const dir = mkdtempSync(join(tmpdir(), 'actors-'));

const write = (text: string, name: string) => {
  const path = join(dir, name);
  writeFileSync(path, text);
  return path;
};

const check = (text: string, name = 'doc.md', people: readonly string[] = []) =>
  checkActors([write(text, name)], { root: dir, people });

// Each sentence is its own paragraph, so sentence `index` is on line `2 * index + 1`, and we
// check them all in one Python run.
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
  ['The committer settles the request.', 'made-up-actor', ['settles']],
  [
    'When a page that isn’t held by the database is read by a query',
    'made-up-actor',
    ['held', 'read'],
  ],
] as const;

test('each thing that is the subject of an action fails with its rule', () => {
  const findings = check(failing.map(([sentence]) => `${sentence}\n`).join('\n'));
  failing.forEach(([, rule, verbs], index) => {
    for (const verb of verbs) {
      expect(findings).toContainEqual(expect.objectContaining({ line: 2 * index + 1, rule, verb }));
    }
  });
  // On a machine with no spaCy, this first run installs it, in about 10 s.
}, 120_000);

test('a person as the subject, a passive with no doer or a person as the doer, and a copula pass', () => {
  const passing = [
    'Data is stored on the host.',
    'The record is written by an owner.',
    'Rows are sorted by key.',
    'You download only the data for a view.',
    'Whoever runs the host can’t read it.',
    'Cloudflare creates the bucket.',
    'A page is 4 KiB.',
    'You keep your app’s data in folders on the host.',
    'An agent opens the pull request, and a joiner sends a request.',
  ];
  expect(
    check(passing.map((sentence) => `${sentence}\n`).join('\n'), 'doc.md', ['owner', 'joiner']),
  ).toEqual([]);
});

test('a role outside the defaults is a person only when you pass it in people', () => {
  expect(check('The owner signs the record.\n')).toEqual([
    expect.objectContaining({ rule: 'made-up-actor', verb: 'signs', subject: 'The owner' }),
  ]);
  expect(check('The owner signs the record.\n', 'doc.md', ['owner'])).toEqual([]);
});

const stacked =
  'Not built: a crypto wallet, for which you’d need a small library to check secp256k1, because WebCrypto doesn’t have it, and email recovery, which is only safe with a delay that every other owner can stop.';

test('you get one finding for a sentence with more than three subordinate clauses, on the line of its first word', () => {
  const findings = check(`Some text.\n\nYou read this on two lines.\n${stacked}\n`, 'doc.md', [
    'owner',
  ]).filter((finding) => finding.rule === 'stacked-clauses');
  expect(findings).toEqual([
    expect.objectContaining({ line: 4, rule: 'stacked-clauses', clauses: 5 }),
  ]);
});

test('you pass with three subordinate clauses, and you set the limit with maxClauses', () => {
  const sentence =
    'The database is stored encrypted on the host, so whoever runs the host can’t read it unless they also run one of the circle’s committers.';
  const clauses = (maxClauses?: number) =>
    checkActors([write(`${sentence}\n`, 'doc.md')], {
      root: dir,
      ...(maxClauses === undefined ? {} : { maxClauses }),
    }).filter((finding) => finding.rule === 'stacked-clauses');
  expect(clauses()).toEqual([]);
  expect(clauses(2)).toEqual([expect.objectContaining({ line: 1, clauses: 3 })]);
});

test('each list item and each table cell is its own sentence', () => {
  const items = [
    'Run the tests that you changed',
    'Read the file that you edit',
    'Name the check that you add',
    'Keep the rules that you wrote',
    'Fix the bug that you found',
  ];
  const text = [
    ...items.map((item) => `- ${item}`),
    '',
    ...items.map((item, index) => `${index + 1}. ${item}`),
    '',
    `| ${items.join(' | ')} |`,
    '',
  ].join('\n');
  expect(check(text).filter((finding) => finding.rule === 'stacked-clauses')).toEqual([]);
  const joined = check(`${items.join(', and ')}.\n`);
  expect(joined.filter((finding) => finding.rule === 'stacked-clauses')).toEqual([
    expect.objectContaining({ rule: 'stacked-clauses', clauses: 5 }),
  ]);
});

test('in TypeScript, you get findings from comments and from strings with a sentence, on their own lines', () => {
  const source = [
    "import { send } from './the host stores the head.ts';",
    '',
    '/**',
    ' * The outbox sends the write again.',
    ' *',
    ' * @param write You pass the write to send.',
    ' * @example',
    " * send('the server refuses it');",
    ' */',
    "const rules = { meaning: 'The committer commits it.' };",
    "it('the host stores the head', () => {});",
    "it('stores the head on the host', () => {});",
    "const code = 'the server => refuses it';",
    "it('the server refuses it', () => {}); // actor-ok: the test quotes the error",
    '',
  ].join('\n');
  expect(check(source, 'code.ts')).toEqual([
    expect.objectContaining({ line: 4, rule: 'made-up-actor', verb: 'sends' }),
    expect.objectContaining({ line: 10, rule: 'made-up-actor', verb: 'commits' }),
    expect.objectContaining({ line: 11, rule: 'made-up-actor', verb: 'stores' }),
  ]);
});

test('in TypeScript, SQL and class lists are code, and a line after a closing tag or a `${}` is right', () => {
  const source = [
    'const query = sql`SELECT value FROM facts WHERE the host stores it`;',
    "const other = 'EXISTS (SELECT 1 FROM facts AS waiting WHERE waiting.id = slot.id)';",
    "const view = <p className='absolute top-[50%] size-8 bg-canvas/80 sm:grid'>text</p>",
    '// The outbox sends it.',
    'const joined = `${list',
    "  .join(', ')}: the host stores the head`;",
    "it('the server refuses it', () => {});",
    '',
  ].join('\n');
  expect(check(source, 'code.tsx')).toEqual([
    expect.objectContaining({ line: 4, rule: 'made-up-actor', verb: 'sends' }),
    expect.objectContaining({ line: 6, rule: 'made-up-actor', verb: 'stores' }),
    expect.objectContaining({ line: 7, rule: 'made-up-actor', verb: 'refuses' }),
  ]);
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

test('a short table label, a link text, and a role that spaCy reads as a verb pass', () => {
  const text = [
    '| The database tests | What it does |',
    '| ------------------ | ------------ |',
    '',
    '- [Package interfaces](docs/interfaces.md): what each package exports, and the contracts you can replace.',
    '',
    'The project lead chooses between measured options, never between guesses.',
    '',
  ].join('\n');
  expect(check(text, 'labels.md', ['lead'])).toEqual([]);
});

test('a sentence in a table cell, and a link as the subject of an action, are still findings', () => {
  const text = [
    '| Storage keeps it. | A job holds no host |',
    '| ----------------- | ------------------- |',
    '',
    '[The host](docs/host.md) refuses the write from [the phone](docs/phone.md), and the server',
    'stores it.',
    '',
  ].join('\n');
  expect(check(text, 'cells.md')).toEqual([
    expect.objectContaining({ line: 1, verb: 'keeps', subject: 'Storage' }),
    expect.objectContaining({ line: 1, verb: 'holds', subject: 'A job' }),
    expect.objectContaining({ line: 4, verb: 'refuses', subject: 'The host' }),
    expect.objectContaining({ line: 5, verb: 'stores', subject: 'the server' }),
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

const withEnvironment = <result>(name: string, value: string, run: () => result): result => {
  const before = process.env[name];
  process.env[name] = value;
  try {
    return run();
  } finally {
    if (before === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = before;
    }
  }
};

test('without Python, the check throws with the install commands', () => {
  withEnvironment('PYTHON', join(dir, 'no-python'), () => {
    expect(() => check('The client refuses it.\n', 'other.md')).toThrow(
      /python3 -m pip install spacy==[\d.]+ \S+en_core_web_sm/,
    );
  });
});

test('a second run of unchanged paragraphs needs no spaCy', () => {
  const text = 'The cache keeps it.\n\nYou read it.\n';
  const first = check(text, 'cached.md');
  // A module named spacy that fails on import hides the installed spaCy from the same Python.
  const hidden = join(dir, 'hidden');
  mkdirSync(hidden);
  writeFileSync(join(hidden, 'spacy.py'), 'raise ImportError("hidden")\n');
  withEnvironment('PYTHONPATH', hidden, () => {
    expect(check(text, 'cached.md')).toEqual(first);
    expect(() => check(`${text}\nThe cache drops it.\n`, 'cached.md')).toThrow(/needs Python 3/);
  });
  expect(first).toEqual([expect.objectContaining({ line: 1, verb: 'keeps' })]);
});
