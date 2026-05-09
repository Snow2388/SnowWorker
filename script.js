(() => {
  const root = document.documentElement;

  const isReducedMotion = () =>
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const readStoredTheme = () => {
    try {
      return localStorage.getItem('theme');
    } catch {
      return null;
    }
  };

  const storeTheme = (theme) => {
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // ignore
    }
  };

  const systemTheme = () => {
    if (!window.matchMedia) return 'dark';
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  };

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    const icon = document.querySelector('[data-theme-toggle] .ms');
    if (icon) icon.textContent = theme === 'light' ? 'light_mode' : 'dark_mode';
  };

  // Init theme
  const initialTheme = readStoredTheme() || systemTheme();
  applyTheme(initialTheme);

  // Theme toggle
  const themeBtn = document.querySelector('[data-theme-toggle]');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = (root.dataset.theme || 'dark') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      storeTheme(next);
    });
  }

  // Mobile nav toggle
  const navToggle = document.querySelector('[data-nav-toggle]');
  const closeNav = () => {
    document.body.dataset.navOpen = '0';
    if (navToggle) navToggle.setAttribute('aria-label', '打开菜单');
    if (navToggle) navToggle.setAttribute('title', '菜单');
    const icon = navToggle?.querySelector('.ms');
    if (icon) icon.textContent = 'menu';
  };
  const openNav = () => {
    document.body.dataset.navOpen = '1';
    if (navToggle) navToggle.setAttribute('aria-label', '关闭菜单');
    if (navToggle) navToggle.setAttribute('title', '关闭');
    const icon = navToggle?.querySelector('.ms');
    if (icon) icon.textContent = 'close';
  };
  if (navToggle) {
    closeNav();
    navToggle.addEventListener('click', () => {
      (document.body.dataset.navOpen === '1') ? closeNav() : openNav();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNav();
    });
    window.addEventListener('click', (e) => {
      if (document.body.dataset.navOpen !== '1') return;
      const nav = document.querySelector('.nav');
      if (!nav) return;
      if (nav.contains(e.target) || navToggle.contains(e.target)) return;
      closeNav();
    });
  }

  // "Now" and year
  const nowEl = document.querySelector('[data-now]');
  if (nowEl) nowEl.textContent = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Reveal on scroll
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const showAll = () => revealEls.forEach((el) => el.classList.add('is-visible'));

  if (isReducedMotion() || revealEls.length === 0) {
    showAll();
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    showAll();
  }

  // Simple "elevate" topbar on scroll
  const topbar = document.querySelector('[data-elevate]');
  if (topbar) {
    const onScroll = () => {
      const y = window.scrollY || 0;
      if (y > 6) topbar.style.boxShadow = '0 10px 40px rgba(0,0,0,.22)';
      else topbar.style.boxShadow = 'none';
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Share cards (render from share-data.json)
  const shareGrid = document.querySelector('[data-share-grid]');
  const getHost = (url) => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return '外链';
    }
  };
  const escapeHtml = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');

  if (shareGrid) {
    const renderItems = (items) => {
      const html = items
        .map((it, idx) => {
          const title = it.title && it.title !== it.url ? it.title : it.url;
          const desc = it.description || '';
          const host = getHost(it.url);
          const badge = it.source || host;
          const img = it.image ? `<img loading="lazy" src="${escapeHtml(it.image)}" alt="">` : '';
          const delay = (idx % 2) * 80;
          return `
            <a class="share-card reveal" style="transition-delay:${delay}ms" target="_blank" rel="noreferrer noopener" href="${escapeHtml(it.url)}">
              <div class="share-card__cover">
                ${img}
                <div class="share-card__badge"><span class="ms" aria-hidden="true">ios_share</span><span>${escapeHtml(badge)}</span></div>
              </div>
              <div class="share-card__body">
                <h3 class="share-card__title">${escapeHtml(title)}</h3>
                <p class="share-card__desc">${escapeHtml(desc || '点击打开原文')}</p>
                <div class="share-card__meta">
                  <span class="share-card__host">${escapeHtml(host)}</span>
                  <span class="share-card__open"><span>打开</span><span class="ms" aria-hidden="true">north_east</span></span>
                </div>
              </div>
            </a>
          `;
        })
        .join('');

      shareGrid.innerHTML = html;

      // Ensure reveal works for dynamically injected nodes
      if ('IntersectionObserver' in window && !isReducedMotion()) {
        const io = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }, { threshold: 0.12 });
        shareGrid.querySelectorAll('.reveal').forEach((el) => io.observe(el));
      } else {
        shareGrid.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      }
    };

    (async () => {
      try {
        const res = await fetch('./share-data.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const items = Array.isArray(data?.items) ? data.items : [];
        if (items.length === 0) throw new Error('empty share-data');
        renderItems(items);
      } catch {
        // Fallback to share-links.json (no metadata)
        try {
          const res2 = await fetch('./share-links.json', { cache: 'no-cache' });
          const links = await res2.json();
          const items = (Array.isArray(links) ? links : []).map((x) => ({
            url: x.url,
            source: x.source,
            title: x.url,
            description: '',
            image: null
          }));
          if (items.length) renderItems(items);
        } catch {
          // ignore
        }
      }
    })();
  }

  // Mail chooser modal (contact)
  const emailTrigger = document.querySelector('[data-email]');
  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', 'readonly');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch {
        return false;
      }
    }
  };

  const showToast = (msg) => {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    document.body.dataset.toast = '1';
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => {
      document.body.dataset.toast = '0';
    }, 2200);
  };

  const ensureModal = () => {
    let overlay = document.querySelector('.overlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-label="选择邮箱">
        <div class="modal__head">
          <div>
            <h3 class="modal__title">选择你要使用的邮箱</h3>
            <p class="modal__sub">已复制博主邮箱到剪贴板，然后会打开你选择的邮箱网页。</p>
          </div>
          <button class="icon-btn" type="button" data-modal-close aria-label="关闭">
            <span class="ms" aria-hidden="true">close</span>
          </button>
        </div>
        <div class="modal__body">
          <div class="modal__grid">
            <button class="choice" type="button" data-mail-provider="qq" data-mail-url="https://mail.qq.com/">
              <span>QQ 邮箱</span><span class="choice__meta">mail.qq.com</span>
            </button>
            <button class="choice" type="button" data-mail-provider="gmail" data-mail-url="https://mail.google.com/">
              <span>Gmail</span><span class="choice__meta">mail.google.com</span>
            </button>
            <button class="choice" type="button" data-mail-provider="163" data-mail-url="https://mail.163.com/">
              <span>网易 163</span><span class="choice__meta">mail.163.com</span>
            </button>
            <button class="choice" type="button" data-mail-provider="outlook" data-mail-url="https://outlook.live.com/mail/">
              <span>Outlook</span><span class="choice__meta">outlook.live.com</span>
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const close = () => {
      document.body.dataset.overlayOpen = '0';
    };
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector('[data-modal-close]')?.addEventListener('click', close);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });

    return overlay;
  };

  if (emailTrigger) {
    const email = emailTrigger.getAttribute('data-email') || '';
    emailTrigger.addEventListener('click', async (e) => {
      e.preventDefault();
      if (!email) return;
      await copyText(email);
      document.body.dataset.overlayOpen = '1';
      showToast(`已复制邮箱：${email}`);
    });

    const overlay = ensureModal();
    overlay.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-mail-url]');
      if (!btn) return;
      const url = btn.getAttribute('data-mail-url');
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      document.body.dataset.overlayOpen = '0';
      showToast(`已复制邮箱：${email}`);
    });
  }

  // Guestbook (contact)
  const gbForm = document.querySelector('[data-guestbook-form]');
  const gbList = document.querySelector('[data-guestbook-list]');
  const gbRefresh = document.querySelector('[data-guestbook-refresh]');
  const gbFocus = document.querySelector('[data-guestbook-focus]');

  const fmtTime = (iso) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch {
      return iso || '';
    }
  };

  const renderGb = (items) => {
    if (!gbList) return;
    if (!items?.length) {
      gbList.innerHTML = `<div class="guestbook__empty">还没有留言，来做第一个吧。</div>`;
      return;
    }
    gbList.innerHTML = items
      .map((it) => {
        const name = (it.name || '匿名').trim() || '匿名';
        const msg = it.message || '';
        const time = fmtTime(it.created_at);
        return `
          <div class="gb-item">
            <div class="gb-item__top">
              <div class="gb-item__name">${escapeHtml(name)}</div>
              <div class="gb-item__time">${escapeHtml(time)}</div>
            </div>
            <div class="gb-item__msg">${escapeHtml(msg)}</div>
          </div>
        `;
      })
      .join('');
  };

  const loadGb = async () => {
    if (!gbList) return;
    try {
      const res = await fetch('/api/guestbook', { cache: 'no-store' });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      const text = await res.text();
      if (!ct.includes('application/json')) {
        throw new Error(
          `接口返回了非 JSON（${res.status} ${res.statusText}）。这通常表示 Functions 未生效，或本地使用静态服务器预览导致 /api 路由回退。`
        );
      }
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('接口返回 JSON 解析失败（可能被 HTML 错误页替换）。');
      }
      if (!res.ok || !data?.ok) throw new Error(data?.error || 'load failed');
      renderGb(data.items);
    } catch (e) {
      gbList.innerHTML = `<div class="guestbook__empty">留言加载失败：${escapeHtml(e?.message || String(e))}</div>`;
    }
  };

  if (gbList) {
    loadGb();
  }
  if (gbRefresh) gbRefresh.addEventListener('click', loadGb);
  if (gbFocus) {
    gbFocus.addEventListener('click', () => {
      const ta = gbForm?.querySelector('textarea[name="message"]');
      if (ta) ta.focus();
    });
  }

  if (gbForm) {
    gbForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = gbForm.querySelector('[data-guestbook-submit]');
      const hint = document.querySelector('[data-guestbook-hint]');
      const formData = new FormData(gbForm);
      const payload = {
        name: String(formData.get('name') || ''),
        message: String(formData.get('message') || ''),
        website: String(formData.get('website') || '')
      };

      if (!payload.message.trim()) {
        showToast('请先写点内容再提交');
        return;
      }

      const prev = submitBtn?.innerHTML;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span class="ms" aria-hidden="true">hourglass_top</span>提交中…`;
      }
      if (hint) hint.textContent = '正在提交…';

      try {
        const res = await fetch('/api/guestbook', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        const text = await res.text();
        if (!ct.includes('application/json')) {
          throw new Error(`接口返回了非 JSON（${res.status} ${res.statusText}），提交未生效。`);
        }
        let data;
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error('接口返回 JSON 解析失败（可能被 HTML 错误页替换）。');
        }
        if (!res.ok || !data?.ok) throw new Error(data?.error || 'submit failed');
        showToast('留言成功，感谢支持');
        gbForm.reset();
        await loadGb();
      } catch (err) {
        showToast(`提交失败：${err?.message || String(err)}`);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (prev) submitBtn.innerHTML = prev;
        }
        if (hint) hint.textContent = '提示：留言公开可见。';
      }
    });
  }
})();

