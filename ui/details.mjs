// HTML text is escaped by the renderer. Body, navigation and related links are formatted fragments.
export function articleLayout(post, {links,updated,projectLinks,more}, esc){
  const {toc,html}=post;
  return `<main id="content" class="reading">
    <div class="post-title">
      <a class="back" href="/posts.html">← 全部文章</a>
      <h1>${esc(post.title)}</h1>
      <div class="byline"><span>${esc(post.category)}</span><time datetime="${post.date}">${post.date}</time>${updated}<span>${Math.max(1,Math.ceil(post.body.length/450))} 分钟阅读</span>${post.tags.map(t=>'<a href="/posts.html?q='+encodeURIComponent(t)+'">#'+esc(t)+'</a>').join('')}</div>
    </div>
    <div class="reader-grid">
      <aside class="toc">${toc.length>=3?`<details open><summary>目录</summary>${links}</details>`:''}</aside>
      <article class="prose">${html}</article>
      <aside class="further">
        ${projectLinks}
        ${more}
        <h2>相关入口</h2><a href="/posts.html">文章归档 →</a><a href="/projects.html">个人作品 →</a>
      </aside>
    </div>
  </main>`;
}

export function workLayout(p, {links,articles}, esc){
  return `
    <div class="post-title">
      <a class="back" href="/projects.html">← 全部作品</a>
      <h1>${esc(p.title)}</h1>
      <p>${esc(p.summary)}</p>
    </div>
    <div class="reader-grid">
      <aside class="work-meta"><h2>${esc(p.status)}</h2><p>${esc(p.role)}</p>
        ${links?'<div class="work-links">'+links+'</div>':''}</aside>
      <article class="prose">${p.html}</article>
      <aside class="further">${articles?'<h2>相关文章</h2>'+articles:''}
        <h2>相关入口</h2><a href="/projects.html">全部作品 →</a><a href="/contact.html">联系我 →</a></aside>
    </div>`;
}
