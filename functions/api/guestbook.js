const json = (data, init = {}) =>
  new Response(JSON.stringify(data, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...(init.headers || {})
    },
    ...init
  });

const normalizeText = (s) =>
  String(s ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

const errMsg = (e) => {
  const msg = String(e?.message || e || 'Unknown error');
  return msg.length > 500 ? `${msg.slice(0, 500)}…` : msg;
};

const hashIp = async (ip) => {
  try {
    const enc = new TextEncoder().encode(String(ip || ''));
    const digest = await crypto.subtle.digest('SHA-256', enc);
    return [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'na';
  }
};

const ensureSchema = async (db) => {
  // Use multiple exec calls to avoid multi-statement edge cases.
  await db.exec(
    `CREATE TABLE IF NOT EXISTS guestbook_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL,
      ip_hash TEXT
    );`
  );
  await db.exec(`CREATE INDEX IF NOT EXISTS idx_guestbook_created_at ON guestbook_messages(created_at);`);
  await db.exec(`CREATE INDEX IF NOT EXISTS idx_guestbook_ip_hash_created_at ON guestbook_messages(ip_hash, created_at);`);
};

export async function onRequestGet({ env }) {
  try {
    if (!env?.DB) {
      return json(
        { ok: false, error: 'Missing D1 binding DB. Please bind a D1 database named DB in Cloudflare Pages.' },
        { status: 500 }
      );
    }

    await ensureSchema(env.DB);

    const limit = 50;
    const { results } = await env.DB
      .prepare(
        `SELECT id, name, message, created_at
         FROM guestbook_messages
         ORDER BY id DESC
         LIMIT ?1`
      )
      .bind(limit)
      .all();

    return json({ ok: true, items: results || [], limit });
  } catch (e) {
    return json(
      {
        ok: false,
        error: `Guestbook GET failed: ${errMsg(e)}`,
        hint: 'Check Cloudflare Pages → Functions logs and verify D1 binding name is DB.'
      },
      { status: 500 }
    );
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env?.DB) {
      return json(
        { ok: false, error: 'Missing D1 binding DB. Please bind a D1 database named DB in Cloudflare Pages.' },
        { status: 500 }
      );
    }

    await ensureSchema(env.DB);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
    }

    // Honeypot (bots)
    if (body?.website) {
      return json({ ok: true });
    }

    const name = normalizeText(body?.name);
    const message = normalizeText(body?.message);

    if (!message) return json({ ok: false, error: 'Message is required' }, { status: 400 });
    if (message.length > 800) return json({ ok: false, error: 'Message too long (max 800)' }, { status: 400 });
    if (name.length > 40) return json({ ok: false, error: 'Name too long (max 40)' }, { status: 400 });

    const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
    const ipHash = await hashIp(ip.split(',')[0]?.trim());

    // Basic rate limit: same IP hash, 1 message / 12s
    const seconds = 12;
    const since = new Date(Date.now() - seconds * 1000).toISOString();
    const { results: recent } = await env.DB
      .prepare(
        `SELECT COUNT(1) as cnt
         FROM guestbook_messages
         WHERE ip_hash = ?1 AND created_at > ?2`
      )
      .bind(ipHash, since)
      .all();
    const cnt = Number(recent?.[0]?.cnt || 0);
    if (cnt > 0) {
      return json(
        { ok: false, error: `Too fast. Please wait ${seconds}s before posting again.` },
        { status: 429, headers: { 'retry-after': String(seconds) } }
      );
    }

    const createdAt = new Date().toISOString();
    const safeName = name ? name.slice(0, 40) : null;
    const safeMessage = message.slice(0, 800);

    const r = await env.DB
      .prepare(
        `INSERT INTO guestbook_messages (name, message, created_at, ip_hash)
         VALUES (?1, ?2, ?3, ?4)`
      )
      .bind(safeName, safeMessage, createdAt, ipHash)
      .run();

    const id = r?.meta?.last_row_id ?? null;
    return json({ ok: true, item: { id, name: safeName, message: safeMessage, created_at: createdAt } }, { status: 201 });
  } catch (e) {
    return json(
      {
        ok: false,
        error: `Guestbook POST failed: ${errMsg(e)}`,
        hint: 'Check Cloudflare Pages → Functions logs and verify D1 binding name is DB.'
      },
      { status: 500 }
    );
  }
}

