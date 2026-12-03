import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface Task {
	id: string
	kind: 'pr' | 'commit' | 'comment' | 'doc' | 'report'
	// write: draft new text from the notes and code. edit: fix an existing agent draft.
	mode: 'write' | 'edit'
	prompt: string
	input: string
	// What a reader must learn from the text. The fact judge checks each one.
	facts: string[]
	// Code names the text must keep, exactly as written.
	names: string[]
	// Prose words in the human or agent text that the task came from.
	referenceWords: number
}

export interface Verdict {
	writer: string
	judge: string
	turns: number
	// The writer's own tool calls by tool name. An Agent or Task call means it started a reviewer.
	tools: Record<string, number>
	facts: boolean[]
	findings: { sentence: string; rule: string }[]
}

const here = import.meta.dirname
export const skillDir = join(here, '../../../skills/writing-standards')
export const tasks: Task[] = JSON.parse(readFileSync(join(here, 'tasks.json'), 'utf8'))

// A draft stays valid until the skill, the tasks, or the harness changes.
const inputs = [
	join(skillDir, 'SKILL.md'),
	join(skillDir, 'words.md'),
	join(skillDir, 'rulebook.md'),
	join(skillDir, 'linter/lint.mjs'),
	join(here, 'tasks.json'),
	join(here, 'generate.ts'),
	join(here, 'harness.ts'),
]
// DRAFTS_CLAUDE_MD names a file that the writer gets as its CLAUDE.md, to test an instruction such as
// a line from a user's own CLAUDE.md. Set it for both generate.ts and the uphill run.
export const claudeMd = process.env.DRAFTS_CLAUDE_MD
if (claudeMd) inputs.push(claudeMd)
// DRAFTS_WRITER names another writer model, such as an older model to compare. Set it for both commands too.
export const writerModel = process.env.DRAFTS_WRITER ?? 'claude-opus-5-5'
const hash = createHash('sha256')
for (const f of inputs) hash.update(readFileSync(f))
if (process.env.DRAFTS_WRITER) hash.update(writerModel)
// Drafts are model output that anyone can generate again, so they stay in the ignored .uphill folder.
export const runDir = join(here, '../../../.uphill/drafts', hash.digest('hex').slice(0, 12))
