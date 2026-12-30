# Snow

[个人主页](https://snowqqqqz.top/) · [文章](https://snowqqqqz.top/posts.html) · [作品](https://snowqqqqz.top/projects.html) · [SnowWorker 案例](https://snowqqqqz.top/projects/snowworker/)

这是 Snow 的个人网站，记录游戏开发、虚幻引擎和日常。页面使用原生 HTML、CSS 和 JavaScript，托管在 GitHub Pages。Cloudflare 提供域名解析和缓存。

## 本地查看

安装 Node.js 22 或更高版本和 Git，无需安装项目依赖。

| 命令 | 用途 |
| --- | --- |
| `npm run published` | 拉取 `gh-pages`，在 [4180 端口](http://127.0.0.1:4180/) 预览完整公开版。追加 `-- --offline` 可改用本机已有快照。 |
| `npm start` | 在 [4173 端口](http://127.0.0.1:4173/) 查看五个基础页面。修改模板后刷新，修改脚本或样式后先更新资源版本。 |
| `npm run versions` | 根据合并后的 CSS 和 JS 内容更新五个模板里的版本号。 |
| `npm run check` | 离线检查脚本、公共布局、导航、内容插槽、旧链接、收藏、资源版本和域名。`npm run build` 执行同样的检查。 |
| `npm run export -- ../Snow-preview` | 把基础模板和合并后的资源导出到新目录。目录已存在时停止。 |
| `npm run shares` | 可选。联网刷新模板用的收藏元数据。仅在维护备用数据时运行，运行后核对标题。 |

两个预览服务只监听本机，均支持 `PORT` 环境变量。`npm run published` 读取一个固定的公开 Git 提交，重新运行可刷新版本。

## 前端结构

文章和作品的正文支持文字链接、网页卡片和点击后展开的网页。普通链接和静态卡片不依赖 JavaScript。生成器把标题、摘要和本地缩略图放入页面，只为允许尝试内嵌的 HTTPS 网页生成展开按钮。前端逻辑在 `ui/reading.js`，样式在 `ui/reading.css`。

访问详情页不会自动加载外站。点击「展开网页」时创建隔离的 iframe，保留「单独打开」入口。点击「收起」时销毁 iframe。同一页面只展开一个网页。

`main` 存放页面骨架和公共界面资源。`gh-pages` 以独立的提交历史保存可直接访问的静态网站。正式站的正文、作品、搜索索引、分享信息、订阅和站点地图由发布流程生成。

- 首页、文章、作品、关于、联系分别使用 `index.html`、`posts.html`、`projects.html`、`about.html` 和 `contact.html`。保留 `data-slot` 插槽和原文摘要的 `#post-1` 至 `#post-4` 锚点。
- 基础样式和脚本分别在 `styles.css`、`script.js`。合并时依次追加 `ui/reading`、`ui/profile`、`ui/discovery` 的 CSS 和 JS。文章和作品详情共用 `ui/details.mjs`。分享图和图标也在 `ui/`。
- 导航当前项带 `aria-current`。首绘前读取主题，支持减少动态效果、键盘跳转和跨标签页同步。正式站可用 Ctrl / ⌘ + K 搜索，打开时才会加载索引。
- 模板保留公开收藏的静态备用清单。修改这个仓库的收藏配置只影响备用数据。正式站在独立的写作后台管理，访客端无需抓取外部标题。

## 发布与恢复

模板经过检查后，发布流程使用审核过的固定版本。直接修改 `main` 不会更新正式站。`gh-pages` 的根目录保留 `CNAME` 和 `.nojekyll`。只发布已确认的公开文件，切勿把工作目录、原稿、后台配置或凭据放进发布分支。

上线后检查域名、HTTPS、站内链接、旧锚点、带版本号的资源和自定义 404。需要回退时，通过发布流程以新提交恢复上一份已验证的快照。不要强制推送或合并两个分支的文件树。
