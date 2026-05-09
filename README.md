# Cloudflare Pages 简单示例站点

这是一个最小静态站点示例，可直接部署到 Cloudflare Pages。包含以下文件：

- [index.html](index.html) — 站点主页
- [styles.css](styles.css) — 样式文件
- [package.json](package.json) — 可选的部署脚本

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
