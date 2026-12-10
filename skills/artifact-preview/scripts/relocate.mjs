// Makes a static build work under the artifact's path, which holds the version id (/_f/<version>/),
// and adds live.js to every page.
// A build made with base './' needs nothing more. A build made with the placeholder as an absolute
// base gets relative paths in HTML and CSS, the base read at runtime in JS, and a head script that
// rewrites the placeholder in streamed RSC text and inline flight data (Waku, Vocs, and other RSC sites).
// Usage: node relocate.mjs <dir> [placeholder=/__artifact_base__]
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const [dir, placeholder = '/__artifact_base__'] = process.argv.slice(2);
if (!dir) throw new TypeError('usage: node relocate.mjs <dir> [placeholder]');

const files = (d) =>
  readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? files(join(d, n)) : [join(d, n)]));
const upOf = (file) => {
  const depth = relative(dir, file).split(sep).length - 1;
  return depth === 0 ? './' : '../'.repeat(depth);
};
const baseScript = (up) =>
  `<script>(function(){var P=${JSON.stringify(placeholder)};var b=new URL(${JSON.stringify(up)},location.href).pathname.replace(/\\/$/,'');self.__ARTIFACT_BASE__=b;var fix=function(s){return typeof s==='string'?s.split(P).join(b):s};var a=self.__FLIGHT_DATA||(self.__FLIGHT_DATA=[]);var push=a.push;a.push=function(){return push.apply(a,[].map.call(arguments,fix))};var f=self.fetch;self.fetch=function(i,o){return f.call(self,i,o).then(function(r){if(!/\\/RSC\\//.test(r.url)||!r.ok)return r;return r.text().then(function(t){return new Response(fix(t),{status:r.status,statusText:r.statusText,headers:r.headers})})})}})();</script>`;

const counts = { html: 0, css: 0, js: 0 };
for (const file of files(dir)) {
  const isHtml = file.endsWith('.html');
  if (!isHtml && !file.endsWith('.css') && !file.endsWith('.js')) {
    continue;
  }
  const text = readFileSync(file, 'utf8');
  const hasPlaceholder = text.includes(placeholder);
  if (!isHtml && !hasPlaceholder) {
    continue;
  }
  const up = upOf(file);
  let out = text;
  if (isHtml) {
    if (hasPlaceholder) {
      out = out
        .replaceAll(`"${placeholder}/`, `"${up}`)
        .replaceAll(`"${placeholder}"`, `"${up}"`)
        .replace(/<head>/, `<head>${baseScript(up)}`);
    }
    if (!out.includes('live.js"')) {
      out = out.replace('</head>', `<script src="${up}live.js" defer></script></head>`);
    }
    counts.html++;
  } else if (file.endsWith('.css')) {
    out = out.replaceAll(`${placeholder}/`, up);
    counts.css++;
  } else {
    out = out.replaceAll('`' + placeholder, '`${self.__ARTIFACT_BASE__}');
    counts.js++;
    if (out.includes(placeholder)) {
      console.warn(`placeholder left in ${relative(dir, file)}`);
    }
  }
  if (out !== text) {
    writeFileSync(file, out);
  }
}
console.log(JSON.stringify(counts));
