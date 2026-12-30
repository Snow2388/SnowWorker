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

(() => {
  const photos = document.querySelectorAll('.prose a.photo');
  if (photos.length && window.HTMLDialogElement?.prototype.showModal) {
    const viewer = document.createElement('dialog');
    viewer.className = 'image-viewer';
    viewer.setAttribute('aria-label','查看大图');
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '关闭 ×';
    const image = document.createElement('img');
    viewer.append(close,image);
    document.body.append(viewer);
    viewer.addEventListener('click',()=>viewer.close());
    for (const photo of photos) {
      photo.addEventListener('click',event=>{
        if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        image.src=photo.href;
        image.alt=photo.querySelector('img').alt;
        viewer.showModal();
      });
    }
  }
  // Cards are ordinary external links without JavaScript. Create a browsing
  // context only after the reader explicitly requests the embedded page.
  let openCard, panelIndex=0;
  for (const button of document.querySelectorAll('.prose .link-expand')) {
    const card=button.closest('.link-card');
    const destination=card.querySelector('.link-destination');
    if(destination?.protocol!=='https:' || destination.origin!==button.dataset.frameOrigin ||
       destination.username || destination.password)continue;
    const title=destination.querySelector('.link-title').firstChild.textContent;
    const panel=document.createElement('div');
    panel.className='link-panel';
    panel.hidden=true;
    do { panel.id='embedded-page-'+(++panelIndex); } while(document.getElementById(panel.id));
    card.append(panel);
    button.setAttribute('aria-controls',panel.id);
    button.setAttribute('aria-label','展开网页 · '+title);
    button.hidden=false;
    button.addEventListener('click',()=>{
      openCard?.close(false);
      const frame=document.createElement('iframe');
      frame.title=title;
      frame.setAttribute('sandbox','allow-scripts');
      frame.setAttribute('referrerpolicy','no-referrer');
      frame.setAttribute('credentialless','');
      const bar=document.createElement('div');
      bar.className='link-toolbar';
      const host=document.createElement('span');
      host.dir='ltr';
      host.textContent=destination.hostname;
      const visit=destination.cloneNode(false);
      visit.className='link-visit';
      visit.textContent='单独打开 ↗';
      const collapse=document.createElement('button');
      collapse.type='button';
      collapse.textContent='收起 ×';
      bar.append(host,visit,collapse);
      const close=(focus=true,failed=false)=>{
        if(openCard?.frame!==frame)return;
        clearTimeout(timer);
        openCard=null;
        panel.replaceChildren();
        panel.hidden=true;
        card.classList.remove('is-open');
        button.setAttribute('aria-expanded','false');
        if(failed){
          button.hidden=true;
          const note=document.createElement('span');
          note.className='link-note';
          note.setAttribute('role','status');
          note.textContent='暂时无法内嵌，请点击标题打开原网页。';
          card.append(note);
        }
        if(focus)(failed?destination:button).focus();
      };
      const fail=()=>close(panel.contains(document.activeElement),true);
      const timer=setTimeout(fail,15000);
      frame.addEventListener('load',()=>clearTimeout(timer),{once:true});
      frame.addEventListener('error',fail,{once:true});
      collapse.addEventListener('click',()=>close());
      openCard={frame,close};
      card.classList.add('is-open');
      button.setAttribute('aria-expanded','true');
      panel.hidden=false;
      frame.src=destination.href;
      panel.replaceChildren(bar,frame);
      collapse.focus({preventScroll:true});
      const top=card.getBoundingClientRect().top;
      if(top<82 || top>innerHeight*.4)card.scrollIntoView({block:'start'});
    });
  }
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]'))openCard?.close();
  });
  window.addEventListener('pagehide',()=>openCard?.close(false));
  const tools = document.querySelector('.archive-tools');
  if (tools) {
    const input = tools.querySelector('input');
    const buttons = [...tools.querySelectorAll('button')];
    const groups = [...document.querySelectorAll('.archive-year')];
    const empty = document.querySelector('.no-match');
    const legacy = document.querySelector('.legacy');
    const url = new URL(location.href);
    let category = url.searchParams.get('category');
    if (!buttons.some(b => b.dataset.categoryFilter === category)) category = '全部';
    input.value = url.searchParams.get('q') || '';
    const update = () => {
      const query = input.value.trim().toLowerCase();
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.categoryFilter === category));
      for (const group of [...groups, legacy]) {
        for (const entry of group.querySelectorAll('article')) {
          entry.hidden = (category !== '全部' && category !== entry.dataset.category) ||
            !entry.textContent.toLowerCase().includes(query);
        }
        group.hidden = !group.querySelector('article:not([hidden])');
      }
      empty.hidden = !legacy.hidden || groups.some(group => !group.hidden);
      for (const [key,value] of [['category',category === '全部' ? '' : category],['q',query]]) {
        if (value) url.searchParams.set(key,value);
        else url.searchParams.delete(key);
      }
      if(location.protocol!=='file:' && location.href!==url.href) history.replaceState(history.state,'',url);
    };
    tools.hidden = false;
    for (const btn of buttons) btn.addEventListener('click', () => {category = btn.dataset.categoryFilter;update()});
    input.addEventListener('input',()=>{url.hash='';update()});
    empty.querySelector('button').addEventListener('click',()=>{category='全部';input.value='';update();input.focus()});
    update();
  }
  const details = document.querySelector('.toc details');
  if(details) {
    if(matchMedia('(max-width:760px)').matches) details.open=false;
    const links=[...details.querySelectorAll('a')];
    const headings=[...document.querySelectorAll('.prose h2,.prose h3')];
    let frame=0;
    const mark=()=>{
      frame=0;
      const index=Math.max(0,headings.findLastIndex(h=>h.getBoundingClientRect().top<=160));
      links.forEach((a,i)=>i===index ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
    };
    mark();
    addEventListener('scroll',()=>{if(!frame) frame=requestAnimationFrame(mark)},{passive:true});
  }
  for(const button of document.querySelectorAll('[data-copy]')){
    button.hidden=false;
    button.setAttribute('aria-live','polite');
    button.addEventListener('click',async()=>{
      const code=button.closest('.code-block').querySelector('code');
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent='已复制';
      } catch {
        const range=document.createRange();
        range.selectNodeContents(code);
        const selection=getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent='已选中，请手动复制';
      }
      clearTimeout(button.timer);
      button.timer=setTimeout(()=>{button.textContent='复制代码'},2200);
    });
  }
})();

(() => {
  const grid=document.querySelector('[data-share-grid]');
  const filters=document.querySelector('.sources');
  if(!grid || !filters) return;
  const entries=[...grid.querySelectorAll('.entry')];
  const source=link=>link.querySelector('span').textContent;
  const names=[...new Set(entries.map(source))];
  if(names.length<2) return;
  filters.replaceChildren();
  for(const name of [null,...names]){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name??'全部';
    button.setAttribute('aria-pressed',String(name===null));
    button.addEventListener('click',()=>{
      for(const el of filters.children) el.setAttribute('aria-pressed',String(el===button));
      for(const link of entries) link.hidden=name!==null && source(link)!==name;
    });
    filters.append(button);
  }
})();

(() => {
  const open=document.querySelector('button.find');
  const dialog=document.getElementById('finder');
  if(!open || !dialog?.showModal) return;
  const input=dialog.querySelector('input');
  const status=dialog.querySelector('.query-status');
  const matches=dialog.querySelector('.matches');
  const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  let rows=null,loading=false;

  function update(){
    if(!rows)return;
    const words=normalize(input.value).split(' ').filter(Boolean);
    const found=[];
    for(const row of rows){
      const {text,title}=row;
      if(!words.every(q=>text.includes(q))) continue;
      found.push({row,score:words.reduce((score,q)=>score+(title===q?4:title.startsWith(q)?3:title.includes(q)?2:1),0)});
    }
    found.sort((a,b)=>b.score-a.score);
    const shown=found.slice(0,words.length?40:6);
    status.textContent=!words.length?'快速访问':found.length===0?'没有匹配的内容，试试更短的关键词。':
      '找到 '+found.length+' 项'+(found.length>shown.length?'，仅显示前 40 项':'');
    matches.replaceChildren();
    for(const {row:{item}} of shown){
      const a=document.createElement('a');
      const label=document.createElement('small');
      const title=document.createElement('b');
      const note=document.createElement('span');
      const url=new URL(item.href,location.origin);
      if(!['http:','https:'].includes(url.protocol))continue;
      const external=url.origin!==location.origin;
      a.href=url.href;
      if(external){a.rel='noopener noreferrer';a.target='_blank'}
      label.textContent=item.group;
      title.textContent=item.title;
      note.textContent=item.note;
      a.append(label,title,note);
      a.dataset.arrow=external?'↗':'→';
      matches.append(a);
    }
    matches.scrollTop=0;
  }
  async function show(){
    if(dialog.open || document.querySelector('dialog[open]')) return;
    dialog.showModal();
    input.focus({preventScroll:true});
    input.select();
    if(rows || loading)return;
    loading=true;
    status.textContent='正在加载…';
    try {
      const res=await fetch(open.dataset.index,{signal:AbortSignal.timeout(8000)});
      if(!res.ok)throw Error();
      rows=(await res.json()).map(item=>({
        item,title:normalize(item.title),
        text:normalize([item.group,item.title,item.note,...(item.keys||[])].join(' '))
      }));
      update();
    }catch{
      rows=null;
      status.textContent='搜索暂时不可用，请关闭后重试。';
    }finally{loading=false}
  }
  open.hidden=false;
  open.addEventListener('click',show);
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if(e.target===dialog || e.target.closest('a'))dialog.close();
  });
  input.addEventListener('input',update);
  dialog.addEventListener('keydown',e=>{
    if(e.isComposing) return;
    if(e.key==='Escape'){
      e.preventDefault();
      dialog.close();
      return;
    }
    const first=matches.firstElementChild;
    if(!first)return;
    if(e.target===input && e.key==='Enter'){
      e.preventDefault();
      first.click();
    }else if(e.key==='ArrowDown' || e.key==='ArrowUp'){
      const a=e.target.closest('a');
      e.preventDefault();
      if(e.key==='ArrowDown') (a?a.nextElementSibling||first:first).focus();
      else (a?a.previousElementSibling||input:matches.lastElementChild).focus();
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing || e.defaultPrevented || e.altKey || e.shiftKey)return;
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){
      e.preventDefault();
      if(dialog.open)dialog.close();else show();
    }
  });
  addEventListener('pagehide',()=>{if(dialog.open)dialog.close()});
})();
