// Structure linter: flags sentence structures that are common in agent prose and rare in human prose.
// Usage: node lint.js FILE|- [--json] [--keep-template]
// lint.js is this file bundled with compromise, so the skill runs with Node alone. Rebuild it with
// `pnpm build:lint` after a change here; test/writingStandards.test.ts fails when it is stale.
// Rule book: ../rulebook.md. Limits: rules.json, set from the tldraw docs at the end of 2025 and the 2024 PRs.
// The agent model: model.json, trained by train.ts on train/*.json. See ../improving.md.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import nlp from 'compromise'
// The build inlines the limits, so lint.mjs runs on its own after a download.
import limits from './rules.json' with { type: 'json' }
import trained from './model.json' with { type: 'json' }

export const defaultRules = limits as Rules
export const defaultModel = trained as Model

export interface Rules {
	minSentences: number
	sentence: {
		verbLateAfterWord: number
		longSentenceWords: number
		longSentenceBreaks: number
		firstSentenceMaxWords: number
		denseDetailTokens: number
	}
	// The human mean of each document measure, printed next to the measure as a guide.
	humanMeans: Record<string, number>
}

// A logistic regression over the features of a sentence. The limits are probabilities of agent text,
// set so that 3% of held-out human sentences and 5% of held-out human documents go over them.
export interface Model {
	bias: number
	weights: Record<string, number>
	limits: { sentence: number; document: number }
}

export interface SentenceResult {
	text: string
	agent: number
	words: number
	verb: number | null
	juxtaposed: boolean
	flags: string[]
}

// ---------- prose extraction ----------
const TEMPLATE =
	/^#{1,4}\s*(change type|test plan|release notes|code changes|how to revert|api changes)\b/im

export function proseSentences(md: string, stripTemplate = true): string[] {
	let t = md.replace(/\r\n/g, '\n')
	t = t.replace(/^---\n[\s\S]*?\n---\n/, '')
	t = t.replace(/<!--[\s\S]*?-->/g, '')
	t = t.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, '\n')
	if (stripTemplate) t = t.split(TEMPLATE)[0]!
	t = t.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
	t = t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
	t = t.replace(/<\/?[A-Za-z][^>\n]*>/g, '')
	t = t.replace(/https?:\/\/\S+/g, 'URL')
	const units: string[] = []
	let para: string[] = []
	const flush = () => {
		if (para.length) units.push(para.join(' '))
		para = []
	}
	for (const line of t.split('\n')) {
		const s = line.trim()
		if (!s || s.startsWith('|') || /^-{3,}$/.test(s) || /^#{1,6}\s/.test(s)) {
			flush()
			continue
		}
		const m = s.match(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.*)/)
		if (m) {
			flush()
			units.push(m[1]!)
			continue
		}
		para.push(s.replace(/^>\s*/, ''))
	}
	flush()
	const out: string[] = []
	for (const u of units)
		for (const s of u.split(/(?<=[.!?])\s+(?=[A-Z`"'(*[])/))
			if (s.trim().split(/\s+/).length >= 3) out.push(s.trim())
	return out
}

// ---------- sentence analysis (parts of speech only) ----------
const SUBORD = new Set([
	'if',
	'when',
	'whenever',
	'because',
	'since',
	'although',
	'though',
	'while',
	'after',
	'before',
	'once',
	'unless',
	'until',
	'as',
])

interface Tok {
	w: string
	pos: string
}

function fineOf(tags: string[], pos: string): string {
	if (pos === 'VERB')
		return tags.includes('PastTense')
			? 'VBD'
			: tags.includes('Gerund')
				? 'VBG'
				: tags.includes('Infinitive')
					? 'VB'
					: 'VBZ'
	if (pos === 'NOUN') return tags.includes('Plural') ? 'NNS' : 'NN'
	return pos
}

function posOf(tags: string[]): string {
	const has = (x: string) => tags.includes(x)
	if (has('Auxiliary') || has('Copula') || has('Modal')) return 'AUX'
	if (has('Verb')) return 'VERB'
	if (has('Pronoun')) return 'PRON'
	if (has('Determiner')) return 'DET'
	if (has('Preposition')) return 'ADP'
	if (has('Conjunction')) return 'CCONJ'
	if (has('Adverb') || has('Negative')) return 'ADV'
	if (has('Adjective')) return 'ADJ'
	if (has('Value')) return 'NUM'
	if (has('ProperNoun')) return 'PROPN'
	return 'NOUN'
}

function tokens(s: string): Tok[] {
	const prepared = s
		.replace(/`[^`]*`/g, 'Foo')
		.replace(/\*\*|__/g, '')
		.replace(/^\[\w+\]\s*/, '')
	const out: Tok[] = []
	for (const term of nlp(prepared).terms().json() as {
		terms: { text: string; tags: string[]; pre: string; post: string }[]
	}[]) {
		const t = term.terms[0]!
		out.push({ w: t.text, pos: posOf(t.tags) })
		for (const ch of t.post.trim()) if (';:,—–'.includes(ch)) out.push({ w: ch, pos: 'PUNCT' })
	}
	// Report style starts with a verb that the tagger reads as a noun or an adjective: "Fixes a link", "Improved X".
	// A noun right before an article, or a first word in -ed, is a verb there.
	const first = out[0]
	if (
		first &&
		/^[A-Z][a-z]+$/.test(first.w) &&
		((first.pos === 'NOUN' && /^(a|an|the)$/i.test(out[1]?.w ?? '')) || (first.pos === 'ADJ' && /ed$/.test(first.w)))
	)
		first.pos = 'VERB'
	return out
}

const isWord = (t: Tok) => t.pos !== 'PUNCT'

// A verb that can head a clause: AUX, or VERB not used as an infinitive, participle modifier, or gerund noun.
function isFiniteVerb(ts: Tok[], i: number): boolean {
	const t = ts[i]!
	if (t.pos === 'AUX') return true
	if (t.pos !== 'VERB') return false
	const prev = ts[i - 1]
	if (prev && prev.w.toLowerCase() === 'to') return false
	if (prev && (prev.pos === 'DET' || prev.pos === 'ADP')) return false
	if (/ing$/i.test(t.w) && !(prev && prev.pos === 'AUX')) return false
	return true
}

const REL_PRON = new Set(['that', 'which', 'who'])

// Main verb index, and whether a relative clause sits in front of it ("A method that needs X throws …").
function mainVerb(ts: Tok[]): {
	verb: number | null
	start: number
	subjectRelative: boolean
	finite: boolean
} {
	let start = 0
	// skip a leading subordinate clause, purpose clause, or prepositional phrase ("If X, …", "To X, …", "In X, …")
	const first = ts.find(isWord)
	if (
		first &&
		(SUBORD.has(first.w.toLowerCase()) ||
			first.w.toLowerCase() === 'to' ||
			first.pos === 'ADP' ||
			first.pos === 'CCONJ')
	) {
		const comma = ts.findIndex((t) => t.w === ',')
		if (comma > 0) start = comma + 1
	}
	let inRelative = false
	let subjectRelative = false
	for (let i = start; i < ts.length; i++) {
		const prev = ts[i - 1]
		if (
			REL_PRON.has(ts[i]!.w.toLowerCase()) &&
			prev &&
			(prev.pos === 'NOUN' || prev.pos === 'PROPN')
		) {
			inRelative = subjectRelative = true
			continue
		}
		if (!isFiniteVerb(ts, i)) continue
		// an auxiliary chain ("can use", "is not awaited") counts at its lexical verb
		let j = i
		while (
			ts[j + 1] &&
			(ts[j + 1]!.pos === 'AUX' || ts[j + 1]!.pos === 'PART' || ts[j + 1]!.pos === 'ADV')
		)
			j++
		const lexical = ts[j + 1]?.pos === 'VERB' && ts[i]!.pos === 'AUX' ? j + 1 : i
		// the first verb after "that/which/who" belongs to the relative clause, not the sentence
		if (inRelative) {
			inRelative = false
			i = lexical
			continue
		}
		return { verb: lexical, start, subjectRelative, finite: true }
	}
	// imperative or report style: a VERB at the start
	const v = ts.findIndex((t, i) => i >= start && t.pos === 'VERB')
	return { verb: v >= 0 ? v : null, start, subjectRelative: false, finite: false }
}

// An indefinite or universal determiner at the head of the subject ("A method …", "Each util …", "Any caller …")
// states a rule about a class of things instead of saying what happens.
const GENERIC_DET = new Set(['a', 'an', 'each', 'every', 'any'])

function hasGenericSubject(ts: Tok[], verb: number | null): boolean {
	if (verb === null) return false
	// the subject starts the main clause: after a leading "If X," clause if there is one
	let from = 0
	for (let i = 0; i < verb; i++) if (ts[i]!.w === ',') from = i + 1
	const head = ts.slice(from, verb).find(isWord)
	return !!head && head.pos === 'DET' && GENERIC_DET.has(head.w.toLowerCase())
}

function hasClause(ts: Tok[]): boolean {
	// a subject-like word followed later by a finite verb
	let subj = false
	for (let i = 0; i < ts.length; i++) {
		const t = ts[i]!
		if (t.pos === 'PRON' || t.pos === 'NOUN' || t.pos === 'PROPN') subj = true
		else if (subj && isFiniteVerb(ts, i)) return true
	}
	return false
}

// Concrete tokens are the most specific level of detail: code spans, numbers, file paths, issue refs, and camelCase names.
// They are found by their shape, not by a word list.
export function concreteTokens(s: string): number {
	// Each shape removes what it matches, so "Foo.tsx" or "#12" counts once, not as a path and a name or number.
	let t = s
	let count = 0
	for (const shape of [
		/`[^`]+`/g,
		/\b[\w-]+\.(ts|tsx|js|md|mdx|json|yml|css)\b|#\d+|\b\w+\/\w+/g,
		/\b[a-z]+[A-Z]\w*\b|\b[A-Z][a-z]+[A-Z]\w*\b/g,
		/\b\d[\d.,]*\b/g,
	]) {
		count += (t.match(shape) ?? []).length
		t = t.replace(shape, ' ')
	}
	return count
}

// Commas, semicolons, colons, dashes, and opening parentheses that break a sentence into parts.
// Code spans and "e.g." are masked first, so their punctuation does not count.
export function breaks(s: string): number {
	const t = s.replace(/`[^`]*`/g, 'x').replace(/\b(e\.g|i\.e)\./gi, 'eg')
	return (t.match(/[,;—–(]|:(?=\s)/g) ?? []).length
}

// Asides in parentheses that hold a detail: a concrete token or a list.
// Call syntax ("getX()"), a whole sentence in parentheses, and a bare issue reference ("(#123)") are not asides.
function detailInParentheses(s: string): boolean {
	for (const m of s.matchAll(/(^|[^\w.])\(((?:`[^`]*`|[^)`])*)\)/g)) {
		const inner = m[2]!.trim()
		if (m.index === 0 && m[1] === '') continue
		if (/^#\d+$/.test(inner)) continue
		if (concreteTokens(inner) > 0 || /[,;]/.test(inner)) return true
	}
	return false
}

// ---------- agent model ----------
// Features are tag n-grams, word n-grams, and shapes. Nouns, names, numbers, and code spans become their tag,
// so the model learns how a sentence is built and which function words and verbs it uses, not its topic.
const TOPIC = new Set(['NN', 'NNS', 'PROPN', 'NUM', 'CODE'])

export function features(text: string, flags: string[]): string[] {
	const prepared = text
		.replace(/`[^`]*`/g, ' Codespan ')
		.replace(/\*\*|__/g, '')
		.replace(/^\[\w+\]\s*/, '')
	const tags = ['<s>']
	const words = ['<s>']
	for (const term of nlp(prepared).terms().json() as {
		terms: { text: string; tags: string[]; post: string }[]
	}[]) {
		const t = term.terms[0]!
		const tag = t.text === 'Codespan' ? 'CODE' : fineOf(t.tags, posOf(t.tags))
		tags.push(tag)
		words.push(TOPIC.has(tag) ? tag : t.text.toLowerCase())
		for (const ch of t.post.trim())
			if (';:,—–()'.includes(ch)) {
				tags.push(ch)
				words.push(ch)
			}
	}
	tags.push('</s>')
	words.push('</s>')
	const f = new Set<string>()
	for (let i = 0; i < tags.length; i++) {
		f.add(`p:${tags[i]}`)
		if (i + 1 < tags.length) f.add(`pp:${tags[i]}_${tags[i + 1]}`)
		if (i + 2 < tags.length) f.add(`ppp:${tags[i]}_${tags[i + 1]}_${tags[i + 2]}`)
		f.add(`w:${words[i]}`)
		if (i + 1 < words.length) f.add(`ww:${words[i]}_${words[i + 1]}`)
	}
	for (const flag of flags) f.add(`flag:${flag.split(' ')[0]}`)
	const n = words.length - 2
	f.add(`len:${n < 6 ? 0 : n < 11 ? 6 : n < 16 ? 11 : n < 21 ? 16 : n < 26 ? 21 : n < 36 ? 26 : 36}`)
	f.add(`parts:${Math.min(breaks(text), 5)}`)
	f.add(`concrete:${Math.min(concreteTokens(text), 5)}`)
	const shapes: [string, RegExp][] = [
		['boldlead', /^\*\*[^*]+\*\*/],
		['bold', /\*\*/],
		['arrow', /→|->/],
		['emdash', /—/],
		['endash', / – /],
		['semicolon', /;/],
		['symbol', /[~≈×Δ·]/],
	]
	for (const [name, re] of shapes) if (re.test(text)) f.add(`shape:${name}`)
	return [...f]
}

export function agentProbability(feats: string[], model: Model): number {
	let z = model.bias
	for (const k of feats) z += model.weights[k] ?? 0
	return 1 / (1 + Math.exp(-z))
}

export function analyse(text: string, rules: Rules, model: Model = defaultModel): SentenceResult {
	const ts = tokens(text)
	const words = ts.filter(isWord)
	const { verb: v, start, subjectRelative, finite } = mainVerb(ts)
	const wordIndex = (i: number) => ts.slice(0, i).filter(isWord).length
	const r: SentenceResult = {
		text,
		agent: 0,
		words: words.length,
		verb: v === null ? null : wordIndex(v),
		juxtaposed: false,
		flags: [],
	}
	// two main clauses side by side: split on ; — : or ", so" and check both sides have a clause
	const raw = ts.map((t) => t.w)
	for (let i = 1; i < ts.length - 1; i++) {
		const w = raw[i]
		const joint =
			w === ';' ||
			w === '—' ||
			w === '–' ||
			w === ':' ||
			(w === ',' && /^(so|then)$/i.test(raw[i + 1] ?? ''))
		if (!joint) continue
		const left = ts.slice(0, i)
		const right = ts.slice(i + 1)
		const leftSub = left.find(isWord)
		if (leftSub && SUBORD.has(leftSub.w.toLowerCase())) continue
		if (hasClause(left) && hasClause(right)) r.juxtaposed = true
	}
	const R = rules.sentence
	// The flag counts from the start of the main clause, so a leading "If X," or "To X," is not penalised (P1).
	// The document metric still counts from the start of the sentence, as the baseline does.
	if (r.verb !== null && r.verb - wordIndex(start) > R.verbLateAfterWord)
		r.flags.push('S1 verb late')
	if (subjectRelative) r.flags.push('S2 relative clause in subject')
	if (r.juxtaposed) r.flags.push('S3 two main clauses')
	if (r.words >= R.longSentenceWords && breaks(text) >= R.longSentenceBreaks)
		r.flags.push('S5 long, many parts')
	// A noun phrase with no finite verb ("A name for debugging") labels a thing. It states no rule.
	if (finite && hasGenericSubject(ts, v)) r.flags.push('S7 generic subject')
	// A footnote marker ("[2] …") and the "(#123)" GitHub adds to a squashed PR title are not details.
	const detail = text.replace(/^\[\w+\]\s*/, '').replace(/\s*\(#\d+\)\s*$/, '')
	if (concreteTokens(detail) >= R.denseDetailTokens)
		r.flags.push('H3 dense detail')
	if (detailInParentheses(text)) r.flags.push('H4 detail in parentheses')
	r.agent = agentProbability(features(text, r.flags), model)
	if (r.agent > model.limits.sentence) r.flags.push('M1 reads like agent prose')
	return r
}

// Words in each list item of the prose, to measure how long list items are.
function listItemWords(md: string, stripTemplate: boolean): number[] {
	let t = md.replace(/\r\n/g, '\n').replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, '\n')
	if (stripTemplate) t = t.split(TEMPLATE)[0]!
	return t
		.split('\n')
		.map((l) => l.match(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.*)/)?.[1])
		.filter((x): x is string => !!x)
		.map((x) => x.split(/\s+/).filter(Boolean).length)
}

export function lint(md: string, rules: Rules, stripTemplate = true, model: Model = defaultModel) {
	const ss = proseSentences(md, stripTemplate)
	const A = ss.map((s) => analyse(s, rules, model))
	const n = A.length
	const pct = (p: string) =>
		n ? (100 * A.filter((a) => a.flags.some((f) => f.startsWith(p))).length) / n : 0
	const lens = A.map((a) => a.words)
	const swings = lens
		.slice(1)
		.map((l, i) => Math.abs(l - lens[i]!))
		.sort((a, b) => a - b)
	const median = (xs: number[]) =>
		xs.length
			? xs.length % 2
				? xs[(xs.length - 1) / 2]!
				: (xs[xs.length / 2 - 1]! + xs[xs.length / 2]!) / 2
			: 0
	const round = (x: number) => Math.round(x * 10) / 10
	const metrics: Record<string, number> = {
		'S1 verb in first 3 words %': round(
			n ? (100 * A.filter((a) => a.verb !== null && a.verb <= 2).length) / n : 0
		),
		'S3 two main clauses %': round(pct('S3')),
		// The baseline counts every sentence of 25 words or more, not only the S5 flags.
		'S5 long %': round(
			n ? (100 * A.filter((a) => a.words >= rules.sentence.longSentenceWords).length) / n : 0
		),
		'H1 first sentence words': A[0]?.words ?? 0,
		'C1 length swing median': median(swings),
		...hierarchy(ss, listItemWords(md, stripTemplate), median, round),
	}
	if (A[0] && A[0].words > rules.sentence.firstSentenceMaxWords)
		A[0].flags.push('H1 long first sentence')
	// The score is the mean agent probability of the sentences, in percent.
	const mean = n ? A.reduce((a, s) => a + s.agent, 0) / n : 0
	const score = Math.round(100 * mean)
	const limit = Math.round(100 * model.limits.document)
	const failures: string[] = []
	if (n >= rules.minSentences && mean > model.limits.document)
		failures.push(`agent score ${score} is above the limit ${limit}`)
	return { n, sentences: A, metrics, score, failures }
}

// General before specific: how much plain text comes before the first concrete token, how dense the detail is,
// how much sits in parentheses, and how long list items are.
function hierarchy(
	ss: string[],
	items: number[],
	median: (xs: number[]) => number,
	round: (x: number) => number
): Record<string, number> {
	const words = (s: string) => s.split(/\s+/).filter(Boolean).length
	const total = ss.reduce((a, s) => a + words(s), 0)
	let before = 0
	for (const s of ss) {
		if (!concreteTokens(s)) {
			before += words(s)
			continue
		}
		const ws = s
			.replace(/`[^`]*`/g, '`x`')
			.split(/\s+/)
			.filter(Boolean)
		before += Math.max(
			0,
			ws.findIndex((w) => concreteTokens(w) > 0)
		)
		break
	}
	const concrete = ss.reduce((a, s) => a + concreteTokens(s), 0)
	const parens = ss.reduce((a, s) => a + (s.match(/\([^)]*\)/g) ?? []).length, 0)
	return {
		'H2 words before first detail': before,
		'H3 detail per 100 words': round(total ? (100 * concrete) / total : 0),
		'H4 parentheses per 10 sentences': round(ss.length ? (10 * parens) / ss.length : 0),
		'H5 list item words median': median([...items].sort((a, b) => a - b)),
	}
}

// ---------- CLI ----------
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
	const args = process.argv.slice(2)
	const file = args.find((a) => !a.startsWith('--'))
	if (!file) {
		console.error('usage: node lint.js FILE|- [--json] [--keep-template]')
		process.exit(2)
	}
	const rules = defaultRules
	const md = readFileSync(file === '-' ? 0 : resolve(file), 'utf8')
	const res = lint(md, rules, !args.includes('--keep-template'))
	const print = (line: string) => process.stdout.write(line + '\n')
	if (args.includes('--json')) print(JSON.stringify(res, null, 1))
	else {
		res.sentences.forEach((a, i) => {
			if (a.flags.length)
				print(`${String(i + 1).padStart(3)}  ${a.flags.join(', ')}\n     ${a.text.slice(0, 200)}`)
		})
		print(`\nDocument (${res.n} sentences)`)
		for (const [k, v] of Object.entries(res.metrics))
			print(`  ${k}: ${v}  (human mean ${rules.humanMeans[k]})`)
		print(
			`  agent score ${res.score} (limit ${Math.round(100 * defaultModel.limits.document)})  ${res.failures.length ? 'FAIL' : 'ok'}`
		)
	}
	process.exit(res.failures.length ? 1 : 0)
}
