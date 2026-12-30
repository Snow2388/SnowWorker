(() => {
  const root = document.documentElement;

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
    root.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#161718':'#ffffff');
    root.querySelector("[data-theme-toggle]").setAttribute("aria-pressed", String(theme === "dark"));
  };

  // The browser may restore a page from history after the theme changed elsewhere.
  const syncTheme = () => {
    const saved = readStoredTheme();
    applyTheme(['dark', 'light'].includes(saved) ? saved : systemTheme());
  };
  syncTheme();
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', syncTheme);
  window.addEventListener('storage', e => {
    if (e.key === 'theme' || e.key === null) syncTheme();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) syncTheme(); });

  // Theme toggle
  const themeBtn = document.querySelector('[data-theme-toggle]');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = (root.dataset.theme || 'dark') === 'dark' ? 'light' : 'dark';
      root.classList.add('switching');
      applyTheme(next);
      clearTimeout(themeBtn.endSwitch);
      themeBtn.endSwitch = setTimeout(() => root.classList.remove('switching'), 350);
      storeTheme(next);
    });
  }

  const yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const summaryToggle = document.querySelector('.summary-toggle');
  if (summaryToggle) {
    const recent = document.getElementById('recent');
    const setExpanded = (expanded) => {
      recent.classList.toggle('expanded', expanded);
      summaryToggle.setAttribute('aria-expanded', String(expanded));
      summaryToggle.textContent = expanded ? '收起摘要' : '展开摘要';
    };
    summaryToggle.hidden = false;
    const syncSummary = () => {
      try { setExpanded(localStorage.getItem('snow:summary') === 'true'); } catch {}
    };
    syncSummary();
    window.addEventListener('storage', e => {
      if (e.key === 'snow:summary' || e.key === null) syncSummary();
    });
    window.addEventListener('pageshow', e => { if (e.persisted) syncSummary(); });
    root.classList.remove('expanded-at-start');
    summaryToggle.addEventListener('click', () => {
      const expanded = !recent.classList.contains('expanded');
      setExpanded(expanded);
      try { localStorage.setItem('snow:summary', String(expanded)); } catch {}
    });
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
        try {
          ta.select();
          return document.execCommand('copy');
        } finally {
          ta.remove();
        }
      } catch {
        return false;
      }
    }
  };

  const ensureModal = () => {
    let overlay = document.querySelector('.overlay');
    if (overlay) return overlay;

    overlay = document.createElement('dialog');
    overlay.setAttribute('aria-label', '选择邮箱');
    overlay.className = 'overlay';
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal__head">
          <div>
            <h3 class="modal__title">选择你要使用的邮箱</h3>
            <p class="modal__sub"></p>
          </div>
          <button class="icon-btn" type="button" data-modal-close aria-label="关闭">
            ×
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

    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.close();
    });
    overlay.querySelector('[data-modal-close]').addEventListener('click', () => overlay.close());
    return overlay;
  };

  if (emailTrigger && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
    const email = emailTrigger.getAttribute('data-email') || '';
    const hint = document.querySelector('[data-email-hint]');
    if (hint) hint.textContent = '点击复制地址并选择邮箱服务商。';
    emailTrigger.addEventListener('click', async (e) => {
      e.preventDefault();
      if (!email) return;
      const copied = await copyText(email);
      overlay.querySelector('.modal__sub').textContent = copied
        ? '地址已复制，可选择邮箱服务商打开网页。'
        : '请手动复制地址：' + email;
      if (!overlay.open) overlay.showModal();
    });

    const overlay = ensureModal();
    const compose=document.createElement('a');
    compose.className='choice';
    compose.href=emailTrigger.href;
    compose.textContent='使用系统邮件应用 ↗';
    overlay.querySelector('.modal__grid').prepend(compose);
    overlay.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-mail-url]');
      if (!btn) return;
      const url = btn.getAttribute('data-mail-url');
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      overlay.close();
    });
  }
})();
