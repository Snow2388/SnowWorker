# cfnew-worker

将原始 `worker.js` 源码迁入并在你的 Cloudflare 账号下部署为新的 Worker。

步骤：

1. 将原始的 `worker.js` 内容复制到本目录的 `worker.js`（替换占位符）。
2. 编辑 `wrangler.toml`：填写 `account_id`，并为需要的 KV 命名空间填写 `id`。
3. 可选：修改 `name` 字段为你想要的 Worker 名称。
4. 安装 `wrangler`：

```bash
npm install -g wrangler
```

5. 登录并发布：

```bash
wrangler login
wrangler publish
```

6. 在 Cloudflare 仪表盘中，将路由 `your-pages-domain.com/cfnew/*` 指向此 Worker（或在 `wrangler.toml` 中配置 `routes` 并使用 `wrangler publish` 部署路由）。

注意事项：
- 如果原 Worker 使用了 KV、Secret、或环境变量，需要在 Cloudflare 控制台中重新创建并绑定这些资源到此 Worker。
- 保持 `compatibility_date = "2026-01-20"` 以确保兼容性。
