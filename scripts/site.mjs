import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve, join } from 'node:path';

const root = new URL('../', import.meta.url);
const source = name => readFileSync(new URL(name, root));
const read = name => {
  if (!['styles.css', 'script.js'].includes(name)) return source(name);
  const extension = name.split('.').pop();
  const extras = ['reading', 'profile', 'discovery'].flatMap(part => [
    Buffer.from('\n'), source('ui/' + part + '.' + extension)
  ]);
  return Buffer.concat([source(name), ...extras]);
};
const templates = {
  'index.html': ['recent', 'shares'],
  'posts.html': ['posts'],
  'projects.html': ['projects'],
  'about.html': ['about'],
  'contact.html': ['contact']
};
const pages = Object.keys(templates);
const types = new Map([
  ...pages.map(file => [file, 'text/html']),
  ['styles.css', 'text/css'], ['script.js', 'text/javascript'],
  ['share-links.json', 'application/json'], ['share-data.json', 'application/json']
]);
const hashes = new Map(['styles.css', 'script.js'].map(file => [
  file, createHash('sha256').update(read(file)).digest('hex').slice(0, 10)
]));
const mode = process.argv[2];
assert([undefined, '--versions', '--preview', '--export'].includes(mode), 'Unknown mode');
assert.equal(read('CNAME').toString().trim(), 'snowqqqqz.top');
assert.equal(read('.nojekyll').length, 0);
const slots = {};
let shared;
for (const page of pages) {
  const original = read(page).toString();
  const html = original.replace(/(styles\.css|script\.js)\?v=[a-f0-9]+/g,
    (_, file) => file + '?v=' + hashes.get(file));
  if (mode === '--versions' && html !== original) writeFileSync(new URL(page, root), html);
  else assert.equal(html === original, true, page + ' needs npm run versions');

  const part = regex => {
    const match = html.match(regex);
    assert(match, page + ' missing ' + regex);
    return match[0];
  };
  const header = part(/<header>[\s\S]*?<\/header>/);
  const marker = ' aria-current="page"';
  assert(header.includes('href="' + page + '"' + marker), page + ' incorrect current page');
  assert.equal(header.split(marker).length, 2);
  assert.deepEqual(Array.from(header.matchAll(/href="(\w+\.html)"/g), m => m[1]), ['index.html', ...pages]);
  const skeleton = [
    part(/<style>[\s\S]*?<\/head>/),
    header.replace(marker, '').replace('<i aria-hidden="true"></i>', ''),
    part(/<svg viewBox="0 0 252 150"[\s\S]*?<\/svg>/),
    part(/<footer>[\s\S]*?<\/footer>/)
  ];
  shared ??= skeleton;
  assert.deepEqual(skeleton, shared, page + ' template mismatch');
  assert.match(header, /aria-current="page">[^<]+<i aria-hidden="true"><\/i>/);
  assert(header.includes('data-theme-toggle'));
  assert(html.includes('src="script.js?v=' + hashes.get('script.js') + '" defer'));
  assert(html.includes('href="styles.css?v=' + hashes.get('styles.css') + '"'));
  assert.deepEqual(Array.from(html.matchAll(/data-slot="([^"]+)"/g), m => m[1]), templates[page]);
  assert.doesNotMatch(html, /guestbook|给我留言|示例项目/);
  slots[page] = html;
}
for (let i = 1; i <= 4; i++) {
  assert(slots['index.html'].includes('href="posts.html#post-' + i + '"'));
  assert(slots['posts.html'].includes('id="post-' + i + '"'));
}
assert.match(slots['contact.html'], /href="mailto:([^"]+)" data-email="\1"/);
assert.doesNotMatch(read('script.js').toString(), /guestbook/);
const links = JSON.parse(read('share-links.json'));
const items = JSON.parse(read('share-data.json')).items;
assert.deepEqual(links.map(x => x.url), items.map(x => x.url), 'Refresh share metadata using npm run shares');
for (const link of links) assert(['https:', 'http:'].includes(new URL(link.url).protocol));
const fallbackLinks = Array.from(slots['index.html'].matchAll(/<a class="entry" href="(https?:\/\/[^"]+)"/g),
  match => match[1].replaceAll('&amp;', '&'));
assert.deepEqual(fallbackLinks, links.map(x => x.url), 'Check the static links in #shares');
console.log('OK: 5 templates, 4 legacy anchors, ' + links.length + ' links, domain and asset versions');

if (mode === '--export') {
  assert(process.argv.length === 4 && process.argv[3], 'Specify a new directory for the public files');
  const target = resolve(process.argv[3]);
  // Start only in a new directory so old files cannot be published accidentally.
  mkdirSync(target);
  const files = [...types.keys(), 'CNAME', '.nojekyll'];
  for (const file of files) writeFileSync(join(target, file), read(file), { flag: 'wx' });
  console.log('Exported', files.length, 'public files to', target);
}

if (mode === '--preview') {
  // Only public pages and their dependencies are reachable from the preview.
  const server = createServer((req, res) => {
    const pathname = req.url.split('?')[0];
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!types.has(file)) return res.writeHead(404).end('Not found');
    try {
      const bytes = read(file);
      res.writeHead(200, { 'Content-Type': types.get(file) + '; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(bytes);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () =>
    console.log('http://127.0.0.1:' + server.address().port + '/'));
}
