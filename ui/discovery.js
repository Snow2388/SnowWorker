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
