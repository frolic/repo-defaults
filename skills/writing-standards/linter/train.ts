// Trains the agent model in model.json on the sentences in train/*.json.
// Usage: node train.ts. Then run `pnpm build:lint`, because lint.mjs bundles the model.
// The corpus files are held out: the training set has no document that shares a sentence with them.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { analyse, defaultRules, features, type Model } from './lint.ts'

type Doc = { source: string; group: string; sentences: string[] }
const dir = import.meta.dirname
const empty: Model = { bias: 0, weights: {}, limits: { sentence: 1, document: 1 } }
const load = (name: string, label: number) =>
	(JSON.parse(readFileSync(join(dir, `train/${name}.json`), 'utf8')) as Doc[]).map((doc) => ({
		label,
		sentences: doc.sentences.map((s) => features(s, analyse(s, defaultRules, empty).flags)),
	}))
const docs = [...load('human', 0), ...load('agent', 1)]

// A fixed seed, so the same data always gives the same model.
let seed = 1
const random = () => {
	seed = (seed + 0x6d2b79f5) | 0
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Features seen in fewer than 5 training sentences are dropped, so one document can't teach the model a word.
function fit(set: typeof docs): Model {
	const rows = set.flatMap((d) => d.sentences.map((f) => ({ f, y: d.label })))
	const count = new Map<string, number>()
	for (const r of rows) for (const k of r.f) count.set(k, (count.get(k) ?? 0) + 1)
	const index = new Map([...count].filter(([, n]) => n >= 5).map(([k], i) => [k, i]))
	const X = rows.map((r) => r.f.flatMap((k) => (index.has(k) ? [index.get(k)!] : [])))
	const agent = rows.filter((r) => r.y).length
	// Each class weighs the same in the loss, although there are more agent sentences.
	const weight = [rows.length / (2 * (rows.length - agent)), rows.length / (2 * agent)]
	const w = new Float64Array(index.size)
	let b = 0
	const order = [...X.keys()]
	for (let epoch = 0; epoch < 15; epoch++) {
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(random() * (i + 1))
			;[order[i], order[j]] = [order[j]!, order[i]!]
		}
		for (const i of order) {
			let z = b
			for (const k of X[i]!) z += w[k]!
			const g = (1 / (1 + Math.exp(-z)) - rows[i]!.y) * weight[rows[i]!.y]!
			b -= 0.05 * g
			for (const k of X[i]!) w[k]! -= 0.05 * (g + 1e-4 * w[k]!)
		}
	}
	const weights: Record<string, number> = {}
	for (const [k, i] of [...index].sort(([a], [c]) => (a < c ? -1 : 1)))
		if (Math.abs(w[i]!) >= 0.05) weights[k] = Math.round(w[i]! * 100) / 100
	return { bias: Math.round(b * 1000) / 1000, weights, limits: empty.limits }
}

const probability = (f: string[], m: Model) => {
	let z = m.bias
	for (const k of f) z += m.weights[k] ?? 0
	return 1 / (1 + Math.exp(-z))
}

// The limits come from 5-fold cross-validation: each human document is scored by a model that did not see it.
const sentenceScores: number[] = []
const documentScores: number[] = []
const folds = docs.map(() => Math.floor(random() * 5))
for (let k = 0; k < 5; k++) {
	const m = fit(docs.filter((_, i) => folds[i] !== k))
	docs.forEach((d, i) => {
		if (folds[i] !== k || d.label) return
		const ps = d.sentences.map((f) => probability(f, m))
		sentenceScores.push(...ps)
		if (ps.length >= defaultRules.minSentences) documentScores.push(ps.reduce((a, p) => a + p, 0) / ps.length)
	})
}
const quantile = (xs: number[], q: number) => xs.sort((a, c) => a - c)[Math.floor(q * xs.length)]!
const model = fit(docs)
model.limits = {
	sentence: Math.round(quantile(sentenceScores, 0.97) * 1000) / 1000,
	document: Math.round(quantile(documentScores, 0.95) * 1000) / 1000,
}
writeFileSync(join(dir, 'model.json'), `${JSON.stringify(model, null, '\t')}\n`)
console.log(
	`${Object.keys(model.weights).length} weights, sentence limit ${model.limits.sentence}, document limit ${model.limits.document}`
)
