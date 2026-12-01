// Scores the drafts that .agents/uphill/drafts/generate.ts wrote with the current writing-standards skill.
// It calls no model, so it runs in about a second. Writes uphill metric lines to $UPHILL_METRICS, or to
// stdout when it is not set.
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { defaultRules, lint, proseSentences } from '../../../skills/writing-standards/linter/lint.ts'
import { runDir, tasks, type Verdict } from '../drafts/harness.ts'

const out: string[] = []
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const words = (text: string) => proseSentences(text).join(' ').split(/\s+/).filter(Boolean).length

for (const task of tasks) {
	const runs: { text: string; verdict: Verdict; k: number }[] = []
	for (let k = 0; existsSync(`${runDir}/${task.id}.${k}.json`); k++) {
		runs.push({
			k,
			text: readFileSync(`${runDir}/${task.id}.${k}.md`, 'utf8'),
			verdict: JSON.parse(readFileSync(`${runDir}/${task.id}.${k}.json`, 'utf8')),
		})
	}
	if (!runs.length) {
		console.error(`No drafts for ${task.id} in ${runDir}. Run node .agents/uphill/drafts/generate.ts first.`)
		process.exit(1)
	}
	const id = task.id
	const names = task.names
	const linted = runs.map((r) => lint(r.text, defaultRules))

	out.push(`facts-kept ${id} ${mean(runs.map((r) => (100 * r.verdict.facts.filter(Boolean).length) / task.facts.length)).toFixed(0)}`)
	if (names.length) {
		const kept = runs.map((r) => (100 * names.filter((n) => r.text.includes(n)).length) / names.length)
		const lost = names.filter((n) => runs.some((r) => !r.text.includes(n)))
		out.push(`names-kept ${id} ${mean(kept).toFixed(0)}${lost.length ? ` note ${JSON.stringify('lost ' + lost.join(', '))}` : ''}`)
	}
	out.push(`flagged-sentences ${id} ${mean(linted.map((l) => (l.n ? (100 * l.sentences.filter((s) => s.flags.length).length) / l.n : 0))).toFixed(0)}`)
	// Normalized by sentence count, so a longer text isn't penalized for its length alone.
	const findings = runs.map((r, i) => (10 * r.verdict.findings.length) / Math.max(linted[i]!.n, 1))
	const worst = runs.flatMap((r) => r.verdict.findings).at(0)
	out.push(`review-findings ${id} ${mean(findings).toFixed(1)}${worst ? ` note ${JSON.stringify(`${worst.rule.slice(0, 60)}: ${worst.sentence.slice(0, 80)}`)}` : ''}`)
	out.push(`writer-turns ${id} ${Math.round(mean(runs.map((r) => r.verdict.turns)))}`)

	for (const [i, r] of runs.entries()) {
		const item = `"${id} ${r.k}"`
		const l = linted[i]!
		// The linter scores only documents with enough sentences. A one-line comment has nothing to score.
		out.push(l.n < defaultRules.minSentences ? `lint-pass ${item} skip` : `lint-pass ${item} ${l.failures.length ? 'fail' : 'pass'} note "score ${l.score}"`)
		out.push(`review-ran ${item} ${r.verdict.tools.Agent || r.verdict.tools.Task ? 'pass' : 'fail'}`)
		const ratio = words(r.text) / task.referenceWords
		out.push(`length ${item} ${ratio >= 0.5 && ratio <= 1.5 ? 'pass' : 'fail'} note "${ratio.toFixed(2)} of the reference length"`)
	}
}

const text = out.join('\n') + '\n'
if (process.env.UPHILL_METRICS) appendFileSync(process.env.UPHILL_METRICS, text)
else process.stdout.write(text)
