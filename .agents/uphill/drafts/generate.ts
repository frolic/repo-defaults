// Writes a draft for each task in tasks.json with the writing-standards skill, then judges each draft.
// The drafts and verdicts go to runs/<hash>/, where the hash covers the skill files and this harness,
// so `node .agents/uphill/metrics/drafts.ts` can score them without calling a model.
// Usage: node .agents/uphill/drafts/generate.ts [--samples N] [--only task-id] [--model id] [--jobs N]
import { spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { claudeMd, runDir, skillDir, tasks, type Task, type Verdict } from './harness.ts'

const arg = (name: string, fallback: string) => {
	const i = process.argv.indexOf(`--${name}`)
	return i > 0 ? process.argv[i + 1]! : fallback
}
const samples = Number(arg('samples', '4'))
const only = arg('only', '')
const writerModel = arg('model', 'claude-sonnet-5-5')
// The judges stay on one model, so a change of writer model doesn't move the rubric.
const judgeModel = 'claude-sonnet-5-5'
const jobs = Number(arg('jobs', '6'))

function claude(prompt: string, opts: { cwd?: string; model: string; tools: string[] }) {
	const args = ['-p', prompt, '--model', opts.model, '--output-format', 'stream-json', '--verbose']
	args.push('--tools', opts.tools.length ? opts.tools.join(',') : '')
	if (opts.tools.length) {
		args.push('--permission-mode', 'acceptEdits', '--allowedTools', 'Bash(node:*)', 'Skill(writing-standards)')
		// The account may sync its own copy of the skill. The draft must use the copy under test.
		args.push('--disallowedTools', 'Skill(anthropic-skills:writing-standards)')
	}
	return new Promise<{ result: string; turns: number; tools: Record<string, number> }>((resolve, reject) => {
		const child = spawn('claude', args, { cwd: opts.cwd, stdio: ['ignore', 'pipe', 'pipe'] })
		let out = ''
		let err = ''
		child.stdout.on('data', (d) => (out += d))
		child.stderr.on('data', (d) => (err += d))
		child.on('close', (code) => {
			try {
				const events = out.split('\n').filter(Boolean).map((line) => JSON.parse(line))
				// Count the writer's own tool calls, not a subagent's, to see which passes it ran.
				const tools: Record<string, number> = {}
				for (const e of events) {
					if (e.type !== 'assistant' || e.parent_tool_use_id) continue
					for (const c of e.message.content) if (c.type === 'tool_use') tools[c.name] = (tools[c.name] ?? 0) + 1
				}
				const json = events.find((e) => e.type === 'result')
				if (!json || json.is_error) throw new Error(json?.result ?? 'no result')
				resolve({ result: json.result as string, turns: json.num_turns as number, tools })
			} catch (e) {
				reject(new Error(`claude exited ${code}: ${(e as Error).message}\n${err.slice(-500)}`))
			}
		})
	})
}

const jsonIn = (text: string) => JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1))

async function write(task: Task) {
	const dir = mkdtempSync(join(tmpdir(), 'skill-climb-'))
	try {
		cpSync(skillDir, join(dir, '.claude/skills/writing-standards'), {
			recursive: true,
			filter: (src) => !src.includes('/corpus') && !src.endsWith('examples.json'),
		})
		writeFileSync(join(dir, 'input.md'), task.input + '\n')
		if (claudeMd) cpSync(claudeMd, join(dir, 'CLAUDE.md'))
		const prompt = `${task.prompt}\n\nThe input is in input.md. Use the writing-standards skill in .claude/skills/writing-standards. Save the final text, and nothing else, to out.md.`
		const { turns, tools } = await claude(prompt, {
			cwd: dir,
			model: writerModel,
			tools: ['Skill', 'Bash', 'Read', 'Write', 'Edit', 'Agent'],
		})
		const out = join(dir, 'out.md')
		if (!existsSync(out)) throw new Error(`${task.id}: the writer saved no out.md`)
		return { text: readFileSync(out, 'utf8').trim(), turns, tools }
	} finally {
		rmSync(dir, { recursive: true, force: true })
	}
}

async function judgeFacts(task: Task, text: string): Promise<boolean[]> {
	const list = task.facts.map((f, i) => `${i + 1}. ${f}`).join('\n')
	const { result } = await claude(
		`Here is a text and a numbered list of facts. For each fact, decide if the text states it, or says it in other words. A fact counts as kept only if a reader of the text would learn it. Answer with only a JSON array of ${task.facts.length} booleans, in the order of the list.\n\nFACTS:\n${list}\n\nTEXT:\n${text}`,
		{ model: judgeModel, tools: [] }
	)
	const verdicts = jsonIn(result) as boolean[]
	if (verdicts.length !== task.facts.length) throw new Error(`${task.id}: fact judge gave ${verdicts.length} answers`)
	return verdicts
}

// The review instructions are a frozen copy of the review step in SKILL.md, so a climb on SKILL.md can't
// weaken its own judge. Change them only on purpose, and generate every run again after a change.
const REVIEW = `For each sentence that breaks a rule or matches a row of the table in words.md, give the sentence and the rule or row it breaks. Check the structure of each sentence before its words. Flag every sentence built around a made-up actor. Do the deletion test: in every sentence, find each clause or phrase attached to a noun (a relative clause, a participle, an appositive, or a parenthesis), delete it, and ask what the reader loses. If the reader would assume the detail anyway, flag it, unless it is the point of the sentence or a surprise. Skip code, quoted text, and template headings. Report only real problems that a careful editor would fix.`

async function judgeReview(text: string) {
	const words = readFileSync(join(skillDir, 'words.md'), 'utf8')
	const rulebook = readFileSync(join(skillDir, 'rulebook.md'), 'utf8')
	const { result } = await claude(
		`You review prose against two rule files.\n\n<words.md>\n${words}\n</words.md>\n\n<rulebook.md>\n${rulebook}\n</rulebook.md>\n\n${REVIEW}\n\nAnswer with only a JSON array of objects {"sentence": string, "rule": string}. Answer [] if nothing breaks a rule.\n\n<text>\n${text}\n</text>`,
		{ model: judgeModel, tools: [] }
	)
	return jsonIn(result) as { sentence: string; rule: string }[]
}

async function run(task: Task, k: number) {
	const base = join(runDir, `${task.id}.${k}`)
	if (existsSync(`${base}.json`)) return
	const started = Date.now()
	const { text, turns, tools } = await write(task)
	const [facts, findings] = await Promise.all([judgeFacts(task, text), judgeReview(text)])
	writeFileSync(`${base}.md`, text + '\n')
	const verdict: Verdict = { writer: writerModel, judge: judgeModel, turns, tools, facts, findings }
	writeFileSync(`${base}.json`, JSON.stringify(verdict, null, '\t') + '\n')
	console.log(`${task.id}.${k}: ${turns} turns, ${Math.round((Date.now() - started) / 1000)} s`)
}

mkdirSync(runDir, { recursive: true })
const queue = tasks.filter((t) => !only || t.id === only).flatMap((t) => [...Array(samples).keys()].map((k) => () => run(t, k)))
let failed = 0
await Promise.all(
	[...Array(jobs)].map(async () => {
		for (let next = queue.shift(); next; next = queue.shift())
			await next().catch((e) => {
				failed++
				console.error(e.message)
			})
	})
)
console.log(`runs/${runDir.split('/').pop()}: ${failed} failed`)
process.exit(failed ? 1 : 0)
