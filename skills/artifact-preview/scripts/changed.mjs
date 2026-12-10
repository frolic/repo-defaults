// Lists the files in <dir> that differ from the last published state, as publish_files entries in
// batches of at most 256, the most one publish_files call takes. It writes the new hashes to
// <state>.next; run `node changed.mjs --published <state>` after the publish to keep them.
// Usage: node changed.mjs <dir> [state=<dir>.hashes.json]
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const batchSize = 256;

if (process.argv[2] === '--published') {
  renameSync(`${process.argv[3]}.next`, process.argv[3]);
  process.exit(0);
}
const dir = resolve(process.argv[2] ?? '');
const state = process.argv[3] ?? `${dir}.hashes.json`;
const files = (d) =>
  readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : [join(d, n)]));
const before = existsSync(state) ? JSON.parse(readFileSync(state, 'utf8')) : {};
const after = Object.fromEntries(
  files(dir).map((f) => [relative(dir, f), createHash('sha256').update(readFileSync(f)).digest('hex')]),
);
const changed = Object.keys(after)
  .filter((path) => before[path] !== after[path])
  .sort((a, b) => (a === 'index.html' ? 1 : b === 'index.html' ? -1 : a.localeCompare(b)));
const remove = Object.keys(before).filter((path) => !(path in after));
const batches = [];
for (let i = 0; i < changed.length; i += batchSize) {
  batches.push(changed.slice(i, i + batchSize).map((path) => ({ as: path, path: join(dir, path) })));
}
writeFileSync(`${state}.next`, JSON.stringify(after));
console.log(JSON.stringify({ total: Object.keys(after).length, changed: changed.length, batches, remove }));
