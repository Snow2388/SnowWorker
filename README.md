# Arc Blog（静态个人博客）

这是一个纯静态的个人博客站点（简约渐变风格 + 轻量动效），可直接部署到 Cloudflare Pages。包含以下文件：

- [index.html](index.html) — 站点主页
- [styles.css](styles.css) — 样式文件
- [script.js](script.js) — 轻量交互（主题切换/滚动渐入/移动端菜单）
- [posts.html](posts.html) — 文章列表页（占位）
- [projects.html](projects.html) — 项目展示页（占位）
- [about.html](about.html) — 关于页（占位）
- [contact.html](contact.html) — 联系页（占位）
- [package.json](package.json) — 可选的部署脚本

本地预览：

```bash
npm run start
```

部署方式（两种常用方法）：

1) 使用 Cloudflare Pages 的 Git 集成（推荐）

- 将本项目推送到 GitHub/GitLab/Bitbucket
- 在 Cloudflare Pages 仪表板中创建一个新项目并连接仓库，默认构建设置对于纯静态站点不需要修改

2) 使用 Wrangler 直接发布（快速，需安装 Wrangler）

安装 Wrangler：

```bash
npm install -g wrangler
```

登录（浏览器交互或使用 API Token）：

```bash
wrangler login
# or
wrangler login --api-key <API_TOKEN>
```

发布（在项目根目录运行）：

```bash
wrangler pages publish . --project-name your-pages-project
```

替换 `your-pages-project` 为你在 Cloudflare Pages 上选择的项目名。

注意：如果你选择通过 Git 集成部署，Cloudflare 会自动构建并发布每次提交。

## 留言板（Cloudflare Pages + D1）

本项目的留言板使用 Cloudflare Pages Functions + D1 数据库实现：

- 接口：`/api/guestbook`（GET 获取最新留言；POST 提交留言）
- 页面：`contact.html`（留言表单 + 留言列表）

### 1) 创建 D1 数据库并绑定

在 Cloudflare 控制台中：

- 进入 **Workers & Pages → D1**
- 创建数据库（例如：`snowworker-guestbook`）
- 进入你的 **Pages 项目 → Settings → Functions → D1 bindings**
- 添加一个 D1 绑定：
  - **Variable name**：`DB`
  - **D1 database**：选择你刚创建的数据库

然后把 `wrangler.toml` 里的 `database_id` 替换为你自己的（可选，但建议用于本地调试）。

### 2) 部署

直接推送到仓库即可。部署后打开 `contact.html`，留言会公开显示给所有访客。
