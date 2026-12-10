// Renames hashed build assets (name-AbC123xy.js) to stable names (name.js) and rewrites every reference,
// so a rebuild changes only the files whose content changed and a publish stays small.
// A build id that changes on every build, such as Waku's `_buildId`, is pinned when you pass a
// pattern whose first group matches it: '"_buildId":"([^"]+)"'.
// Usage: node stabilize.mjs <dir> [buildIdPattern]
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, buildIdPattern] = process.argv.slice(2);
if (!dir) throw new TypeError('usage: node stabilize.mjs <dir> [buildIdPattern]');

const files = (d) =>
  readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : [join(d, n)]));
const isText = (file) => /\.(html|txt|js|mjs|css|json|map)$/.test(file);
const stableOf = (name) =>
  name.replace(/-[A-Za-z0-9_-]{8}\.(js|css)$/, '.$1').replace(/-[0-9a-f]{12}\.json$/, '.json');

const assets = join(dir, 'assets');
const names = existsSync(assets) ? readdirSync(assets) : [];
const counts = {};
for (const name of names) {
  counts[stableOf(name)] = (counts[stableOf(name)] ?? 0) + 1;
}
// Two assets with one stable name keep their hashes, so neither overwrites the other.
const renames = names.filter((n) => stableOf(n) !== n && counts[stableOf(n)] === 1).map((n) => [n, stableOf(n)]);

let buildId;
if (buildIdPattern) {
  const pattern = new RegExp(buildIdPattern);
  for (const file of files(dir).filter(isText)) {
    buildId = readFileSync(file, 'utf8').match(pattern)?.[1];
    if (buildId) {
      break;
    }
  }
  if (buildId) {
    renames.push([buildId, 'preview0']);
  } else {
    console.warn(`no build id matches ${buildIdPattern}`);
  }
}

if (renames.length > 0) {
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(renames.map(([from]) => escape(from)).join('|'), 'g');
  const map = Object.fromEntries(renames);
  for (const file of files(dir).filter(isText)) {
    const text = readFileSync(file, 'utf8');
    const next = text.replace(pattern, (match) => map[match]);
    if (next !== text) {
      writeFileSync(file, next);
    }
  }
  for (const [from, to] of renames) {
    if (from !== buildId) {
      renameSync(join(assets, from), join(assets, to));
    }
  }
}
console.log(`${renames.length} renamed`);
