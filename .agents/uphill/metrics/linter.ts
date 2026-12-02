// Measures the writing-standards linter against its fixed corpus and reviewer examples.
// Writes uphill metric lines to $UPHILL_METRICS, or to stdout when it is not set.
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyse, defaultRules, lint } from '../../../skills/writing-standards/linter/lint.ts';

const linter = join(import.meta.dirname, '../../../skills/writing-standards/linter');
const out: string[] = [];
const quote = (s: string) => JSON.stringify(s.slice(0, 80));
const flagIds = (text: string) => analyse(text, defaultRules).flags.map((flag) => flag.split(' ')[0]!);
const corpus = (name: string) =>
  readFileSync(join(linter, `corpus/${name}.txt`), 'utf8').trim().split('\n');

// Per-rule flag rates, one sentence at a time, as test/writingStandards.test.ts measures them.
const rates = (name: string) => {
  const sentences = corpus(name);
  const count = new Map<string, number>();
  for (const sentence of sentences) {
    for (const id of new Set(flagIds(sentence))) count.set(id, (count.get(id) ?? 0) + 1);
  }
  return (id: string) => (100 * (count.get(id) ?? 0)) / sentences.length;
};
const human = rates('human');
const agent = rates('agent');
for (const id of ['S1', 'S2', 'S3', 'S5', 'S7', 'H3', 'H4']) {
  // A human rate of 0 would divide by zero, so it counts as 0.1%.
  out.push(`rule-separation ${id} ${(agent(id) / Math.max(human(id), 0.1)).toFixed(2)}`);
  out.push(`human-flag-rate ${id} ${human(id).toFixed(1)}`);
}

// Agent and human sentences with at least one flag.
const anyFlag = (name: string) => corpus(name).filter((s) => flagIds(s).length > 0).length / 8;
out.push(`sentence-catch agent ${anyFlag('agent').toFixed(1)}`);
out.push(`sentence-catch human ${anyFlag('human').toFixed(1)}`);

// Passages of 3 and 5 sentences: the percent that get the right verdict, over both corpus files.
for (const size of [3, 5]) {
  let right = 0;
  let total = 0;
  for (const name of ['human', 'agent']) {
    const sentences = corpus(name);
    for (let i = 0; i + size <= sentences.length; i += size) {
      const failed = lint(sentences.slice(i, i + size).join(' '), { ...defaultRules, minSentences: 1 }).failures.length > 0;
      if (failed === (name === 'agent')) right++;
      total++;
    }
  }
  out.push(`passage-accuracy "${size} sentences" ${((100 * right) / total).toFixed(1)}`);
}

// Drafts written with the skill, and the sentences a reviewer agent flagged in them. A flag on a sentence the
// reviewer flagged is a catch. A flag on any other sentence is probably a false flag, though the reviewer can miss.
type Reviewed = { draft: string; text: string; findings: string[] };
const reviewed = JSON.parse(
  readFileSync(join(import.meta.dirname, '../linter/reviewed.json'), 'utf8'),
) as Reviewed[];
let found = 0;
let caught = 0;
let clean = 0;
let falseFlags = 0;
for (const draft of reviewed) {
  for (const sentence of lint(draft.text, defaultRules).sentences) {
    const flagged = sentence.flags.length > 0;
    const head = sentence.text.slice(0, 40);
    if (draft.findings.some((f) => f.includes(head) || sentence.text.includes(f.slice(0, 40)))) {
      found++;
      if (flagged) caught++;
    } else {
      clean++;
      if (flagged) falseFlags++;
    }
  }
}
out.push(`reviewer-catch found ${((100 * caught) / found).toFixed(1)}`);
out.push(`reviewer-catch clean ${((100 * falseFlags) / clean).toFixed(1)}`);

// Documents of 40 sentences. Agent documents must fail and human documents must pass.
for (const name of ['human', 'agent']) {
  const sentences = corpus(name);
  for (let i = 0; i < sentences.length; i += 40) {
    const result = lint(sentences.slice(i, i + 40).join(' '), defaultRules);
    const ok = name === 'human' ? result.failures.length === 0 : result.failures.length > 0;
    out.push(`doc-verdict "${name} ${i / 40 + 1}" ${ok ? 'pass' : 'fail'} note "score ${result.score}"`);
  }
}

// Reviewer examples. Todo examples count too, so open gaps lower the score.
type Example = { text: string; expect: 'pass' | 'fail'; todo?: string };
for (const example of JSON.parse(readFileSync(join(linter, 'examples.json'), 'utf8')) as Example[]) {
  const flagged = flagIds(example.text).length > 0;
  const ok = example.expect === 'fail' ? flagged : !flagged;
  const note = example.todo === undefined ? '' : ` note ${quote(`todo: ${example.todo}`)}`;
  out.push(`examples ${quote(example.text)} ${ok ? 'pass' : 'fail'}${note}`);
}

const text = `${out.join('\n')}\n`;
if (process.env.UPHILL_METRICS) appendFileSync(process.env.UPHILL_METRICS, text);
else process.stdout.write(text);
