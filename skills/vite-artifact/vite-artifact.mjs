// Builds a site for a Claude artifact and lists the files to publish.
//
//   node vite-artifact.mjs build       builds now
//   node vite-artifact.mjs watch       waits for a source change after the last build, then builds
//   node vite-artifact.mjs published   records the last build as published, so the next lists only changes
//
// Each build writes <dir>/publish.json: { builtAt, total, changed, batches, remove }. `batches` holds
// the changed files as publish_files entries, at most 256 per call. <dir> is $VITE_ARTIFACT_DIR, or
// ~/vite-artifact, and holds config.json (see config.example.json).
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';

const here = dirname(new URL(import.meta.url).pathname);
const dir = resolve(process.env.VITE_ARTIFACT_DIR ?? join(homedir(), 'vite-artifact'));
const config = JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8'));
const site = resolve(config.site);
const placeholder = '/__artifact_base__';
const out = join(dir, 'site');
const hashes = join(dir, 'hashes.json');
const publish = join(dir, 'publish.json');
const batchSize = 256;
const quietMs = 3000;

const files = (d) =>
  readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : [join(d, n)]));

// Copies the build, makes it work under the artifact's path, and keeps file names stable.
function prepare() {
  rmSync(out, { recursive: true, force: true });
  cpSync(join(site, config.out ?? 'dist'), out, { recursive: true });
  for (const path of config.drop ?? []) {
    rmSync(join(out, path), { recursive: true, force: true });
  }
  cpSync(join(here, 'live.js'), join(out, 'live.js'));
  stabilize();
  relocate();
}

// Hashed names (name-AbC123xy.js) become stable (name.js), and a build id that changes on every
// build is pinned, so a rebuild changes only the files whose content changed.
function stabilize() {
  const isText = (file) => /\.(html|txt|js|mjs|css|json|map)$/.test(file);
  const stableOf = (name) =>
    name.replace(/-[A-Za-z0-9_-]{8}\.(js|css)$/, '.$1').replace(/-[0-9a-f]{12}\.json$/, '.json');
  const assets = join(out, 'assets');
  const names = existsSync(assets) ? readdirSync(assets) : [];
  const count = {};
  for (const name of names) {
    count[stableOf(name)] = (count[stableOf(name)] ?? 0) + 1;
  }
  // Two assets with one stable name keep their hashes, so neither overwrites the other.
  const renames = names.filter((n) => stableOf(n) !== n && count[stableOf(n)] === 1).map((n) => [n, stableOf(n)]);
  const text = files(out).filter(isText);
  let buildId;
  if (config.buildIdPattern) {
    const pattern = new RegExp(config.buildIdPattern);
    buildId = text.map((file) => readFileSync(file, 'utf8').match(pattern)?.[1]).find(Boolean);
    if (buildId) {
      renames.push([buildId, 'preview0']);
    } else {
      console.warn(`no build id matches ${config.buildIdPattern}`);
    }
  }
  if (renames.length === 0) {
    return;
  }
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(renames.map(([from]) => escape(from)).join('|'), 'g');
  const map = Object.fromEntries(renames);
  for (const file of text) {
    const before = readFileSync(file, 'utf8');
    const after = before.replace(pattern, (match) => map[match]);
    if (after !== before) {
      writeFileSync(file, after);
    }
  }
  for (const [from, to] of renames) {
    if (from !== buildId) {
      renameSync(join(assets, from), join(assets, to));
    }
  }
}

// The artifact's path holds the version id (/_f/<version>/), so the site must work under any path.
// A build with base './' needs only live.js. A build with the placeholder as its base gets relative
// paths in HTML and CSS, the base read at runtime in JS, and a head script that rewrites the
// placeholder in streamed RSC text and inline flight data (Waku, Vocs, and other RSC sites).
function relocate() {
  const upOf = (file) => {
    const depth = relative(out, file).split(sep).length - 1;
    return depth === 0 ? './' : '../'.repeat(depth);
  };
  const baseScript = (up) =>
    `<script>(function(){var P=${JSON.stringify(placeholder)};var b=new URL(${JSON.stringify(up)},location.href).pathname.replace(/\\/$/,'');self.__ARTIFACT_BASE__=b;var fix=function(s){return typeof s==='string'?s.split(P).join(b):s};var a=self.__FLIGHT_DATA||(self.__FLIGHT_DATA=[]);var push=a.push;a.push=function(){return push.apply(a,[].map.call(arguments,fix))};var f=self.fetch;self.fetch=function(i,o){return f.call(self,i,o).then(function(r){if(!/\\/RSC\\//.test(r.url)||!r.ok)return r;return r.text().then(function(t){return new Response(fix(t),{status:r.status,statusText:r.statusText,headers:r.headers})})})}})();</script>`;
  for (const file of files(out)) {
    const isHtml = file.endsWith('.html');
    if (!isHtml && !file.endsWith('.css') && !file.endsWith('.js')) {
      continue;
    }
    const text = readFileSync(file, 'utf8');
    if (!isHtml && !text.includes(placeholder)) {
      continue;
    }
    const up = upOf(file);
    let next = text;
    if (isHtml) {
      if (text.includes(placeholder)) {
        next = next
          .replaceAll(`"${placeholder}/`, `"${up}`)
          .replaceAll(`"${placeholder}"`, `"${up}"`)
          .replace(/<head>/, `<head>${baseScript(up)}`);
      }
      next = next.replace('</head>', `<script src="${up}live.js" defer></script></head>`);
    } else if (file.endsWith('.css')) {
      next = next.replaceAll(`${placeholder}/`, up);
    } else {
      next = next.replaceAll('`' + placeholder, '`${self.__ARTIFACT_BASE__}');
      if (next.includes(placeholder)) {
        console.warn(`placeholder left in ${relative(out, file)}`);
      }
    }
    if (next !== text) {
      writeFileSync(file, next);
    }
  }
}

// Lists the files that differ from the last published build, with index.html last so that a
// page arrives after the assets it names.
function changes(builtAt) {
  const before = existsSync(hashes) ? JSON.parse(readFileSync(hashes, 'utf8')) : {};
  const after = Object.fromEntries(
    files(out).map((f) => [relative(out, f), createHash('sha256').update(readFileSync(f)).digest('hex')]),
  );
  const changed = Object.keys(after)
    .filter((path) => before[path] !== after[path])
    .sort((a, b) => (a === 'index.html' ? 1 : b === 'index.html' ? -1 : a.localeCompare(b)));
  const batches = [];
  for (let i = 0; i < changed.length; i += batchSize) {
    batches.push(changed.slice(i, i + batchSize).map((path) => ({ as: path, path: join(out, path) })));
  }
  const remove = Object.keys(before).filter((path) => !(path in after));
  writeFileSync(`${hashes}.next`, JSON.stringify(after));
  return { builtAt, total: Object.keys(after).length, changed: changed.length, batches, remove };
}

function build() {
  const builtAt = new Date().toISOString();
  writeFileSync(join(dir, 'built'), builtAt);
  try {
    execSync(config.build, { cwd: site, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
  } catch (error) {
    console.log(`build failed:\n${String(error.stdout).slice(-3000)}${String(error.stderr).slice(-3000)}`);
    process.exit(1);
  }
  prepare();
  const result = changes(builtAt);
  writeFileSync(publish, JSON.stringify(result));
  console.log(`${result.changed} changed of ${result.total} files in ${result.batches.length} batches, ${result.remove.length} removed`);
  if (result.total > 512) {
    console.log('over the 512 files an artifact holds: add paths to drop');
  }
}

// The newest change under the watched paths, in ms, without node_modules or the ignored paths.
function newest() {
  const skip = ['node_modules', ...(config.ignore ?? [])].map((path) => resolve(site, path));
  const walk = (path) => {
    if (skip.some((s) => path === s || path.startsWith(s + sep)) || !existsSync(path)) {
      return 0;
    }
    const stat = statSync(path);
    return stat.isDirectory() ? Math.max(0, ...readdirSync(path).map((n) => walk(join(path, n)))) : stat.mtimeMs;
  };
  return Math.max(0, ...(config.watch ?? ['.']).map((path) => walk(resolve(site, path))));
}

async function watch() {
  const stamp = join(dir, 'built');
  const last = existsSync(stamp) ? Date.parse(readFileSync(stamp, 'utf8')) : 0;
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  while (newest() <= last) {
    await sleep(1000);
  }
  // Several workers edit at once: wait until nothing changed for a moment, so one build takes all their edits.
  while (Date.now() - newest() < quietMs) {
    await sleep(500);
  }
  build();
}

const command = process.argv[2];
if (command === 'build') {
  build();
} else if (command === 'watch') {
  await watch();
} else if (command === 'published') {
  renameSync(`${hashes}.next`, hashes);
} else {
  throw new TypeError('usage: node vite-artifact.mjs build | watch | published');
}
