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
