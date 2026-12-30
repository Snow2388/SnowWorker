import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd, timeout: 30000, maxBuffer: 16 * 1024 * 1024 });
const ref = 'refs/remotes/origin/gh-pages';
if (!process.argv.includes('--offline')) git('fetch', '--no-tags', 'origin', 'refs/heads/gh-pages:' + ref);
const sha = git('rev-parse', '--verify', ref).toString().trim();
const files = new Set(git('ls-tree', '-r', '-z', '--name-only', sha).toString().split('\0'));
const read = file => git('show', sha + ':' + file);
if (!files.has('index.html') || !files.has('404.html') || !files.has('.nojekyll') ||
    read('CNAME').toString().trim() !== 'snowqqqqz.top') {
  throw Error('未找到有效的站点快照。请核对 origin/gh-pages。');
}
const mime = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain'
};
// Read a fixed revision directly from Git. Do not expose the working directory.
const server = createServer((req, res) => {
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host || '')) return res.writeHead(403).end();
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  let file = req.url.split('?')[0].slice(1);
  if (!file || file.endsWith('/')) file += 'index.html';
  if (!files.has(file) && files.has(file + '/index.html')) {
    return res.writeHead(301, { Location: '/' + file + '/' }).end();
  }
  const ok = files.has(file) && Object.hasOwn(mime, extname(file));
  if (!ok) file = '404.html';
  try {
    const bytes = read(file);
    res.writeHead(ok ? 200 : 404, {
      'Content-Type': mime[extname(file)], 'Content-Length': bytes.length,
      'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex'
    }).end(req.method === 'HEAD' ? undefined : bytes);
  } catch {
    res.writeHead(500).end('Cannot read the published revision');
  }
});
server.listen(Number(process.env.PORT || 4180), '127.0.0.1', () => {
  console.log('Snow · ' + sha + ' · http://127.0.0.1:' + server.address().port + '/');
});
