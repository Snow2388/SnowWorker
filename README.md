集成 CFnew 子页面说明：

本仓库已添加一个子页面目录 `cfnew/`（见 `cfnew/index.html`），用于嵌入已部署的 CFnew 终端。
CFnew 部署要点（简要）：

1. CFnew 官方仓库支持部署到 Cloudflare Workers/Pages，仓库中包含 `wrangler.toml`，并要求 `compatibility_date` 为 `2026-01-20`。
2. 常见部署步骤：
	- 安装 `wrangler`：`npm install -g wrangler`
	- 在 Cloudflare 上创建 KV 命名空间并在 `wrangler`/控制台中将其绑定为环境变量 `C`（图形化配置所需）。
	- 配置 `wrangler.toml` 或 Cloudflare 控制台的环境变量，例如 `UUID`（或使用自定义路径 `d`）、`p`、`s` 等。详见 CFnew 仓库 README。
	- 部署：`wrangler publish` 或使用 Cloudflare 控制台部署。确保控制台或 `wrangler.toml` 中的 `compatibility_date` 为 `2026-01-20`。

3. 部署后可以通过 `/{UUID}` 或自定义路径访问图形化配置界面与终端页面。
如果需要，我可以：

- 帮你把 `cfnew` 仓库克隆并尝试在本地 build（如果仓库是静态构建）；
- 或者协助完成 CF Workers 的 `wrangler` 部署并把最终 URL 填入 `cfnew/index.html`（自动化替换）。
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
