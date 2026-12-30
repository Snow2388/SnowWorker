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
