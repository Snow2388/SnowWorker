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
