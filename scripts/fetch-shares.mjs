import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const inputPath = path.join(rootDir, 'share-links.json');
const outputPath = path.join(rootDir, 'share-data.json');

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const decodeHtml = (s) =>
  String(s)
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");

const cleanText = (s) =>
  decodeHtml(String(s || ''))
    .replace(/\s+/g, ' ')
    .trim();

const pickMeta = (html, ...names) => {
  for (const name of names) {
    const re = new RegExp(
      `<meta[^>]+(?:property|name)=["']${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      'i'
    );
    const m = html.match(re);
    if (m?.[1]) return cleanText(m[1]);
  }
  return null;
};

const pickTitle = (html) => {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m?.[1] ? cleanText(m[1]) : null;
};

const toAbsoluteUrl = (baseUrl, maybeUrl) => {
  if (!maybeUrl) return null;
  try {
    return new URL(maybeUrl, baseUrl).toString();
  } catch {
    return null;
  }
};

const fetchHtml = async (url) => {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: {
        'user-agent': USER_AGENT,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      signal: controller.signal
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (!ct.toLowerCase().includes('text/html')) throw new Error(`Not HTML (${ct})`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
};

const jinaProxyUrl = (url) => {
  try {
    const u = new URL(url);
    // r.jina.ai proxy format: https://r.jina.ai/http(s)://host/path
    const scheme = u.protocol === 'https:' ? 'https' : 'http';
    return `https://r.jina.ai/${scheme}://${u.host}${u.pathname}${u.search}`;
  } catch {
    return null;
  }
};

const fetchHtmlWithFallback = async (url) => {
  try {
    return await fetchHtml(url);
  } catch (e) {
    const msg = String(e?.message || e);
    // Common bot-block response for some sites (e.g. Zhihu)
    if (!/HTTP\s+(403|429)/i.test(msg)) throw e;
    const proxied = jinaProxyUrl(url);
    if (!proxied) throw e;
    return await fetchHtml(proxied);
  }
};

const inferSource = (url) => {
  const host = (() => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  })();
  if (host.includes('zhihu.com')) return '知乎专栏';
  if (host.includes('mp.weixin.qq.com')) return '公众号';
  if (host.includes('csdn.net')) return 'CSDN';
  return host || '外链';
};

const buildItem = async ({ url, source }) => {
  const startedAt = Date.now();
  const base = { url, source: source || inferSource(url) };
  try {
    const html = await fetchHtmlWithFallback(url);
    const title =
      pickMeta(html, 'og:title', 'twitter:title') ||
      pickTitle(html) ||
      base.url;
    const description =
      pickMeta(html, 'og:description', 'description', 'twitter:description') || '';
    const image =
      toAbsoluteUrl(url, pickMeta(html, 'og:image', 'twitter:image')) || null;

    return {
      ...base,
      title: cleanText(title),
      description: cleanText(description),
      image,
      fetchedAt: new Date().toISOString(),
      fetchMs: Date.now() - startedAt
    };
  } catch (e) {
    return {
      ...base,
      title: base.url,
      description: '',
      image: null,
      fetchedAt: new Date().toISOString(),
      error: String(e?.message || e),
      fetchMs: Date.now() - startedAt
    };
  }
};

const main = async () => {
  const raw = await readFile(inputPath, 'utf8');
  const links = JSON.parse(raw);
  if (!Array.isArray(links) || links.length === 0) {
    throw new Error('share-links.json is empty or invalid');
  }

  // Ensure scripts dir exists when run from clean checkout
  await mkdir(path.join(rootDir, 'scripts'), { recursive: true });

  const previous = await readFile(outputPath, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '{"items":[]}';
    throw error;
  });
  const saved = new Map(JSON.parse(previous).items.map(item => [item.url, item]));
  const out = [];
  for (let i = 0; i < links.length; i++) {
    const item = links[i];
    if (!item?.url) continue;
    const result = await buildItem(item);
    const prior = saved.get(item.url);
    if (result.error || result.title === item.url) {
      if (prior?.title && prior.title !== item.url) {
        result.title = prior.title;
        result.description = prior.description;
        result.image = prior.image;
      }
    }
    out.push(result);
    // Be polite
    if (i < links.length - 1) await sleep(650);
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    items: out
  };

  await writeFile(outputPath, JSON.stringify(payload, null, 2), 'utf8');
  process.stdout.write(`Wrote ${out.length} items -> ${path.relative(rootDir, outputPath)}\n`);
};

main().catch((e) => {
  process.stderr.write(`${e?.stack || e}\n`);
  process.exit(1);
});

