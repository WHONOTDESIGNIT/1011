# 1011 · iplmanufacturer.com

iShine Technology 官网。Astro 5 + Netlify，22 语言（en 无前缀，其余 `/xx/`）。

## 唯一有效的结构

| 路径 | 作用 |
|---|---|
| `astro/` | 构建与部署入口；`netlify.toml` 的 `base = "astro/"` |
| `astro/messages/*.json` | 线上语言包（22 个）。意大利语同样取自静态 `astro/messages/it.json` |
| `ops/seo/` | SEO 定时任务脚本与凭据（Windows 计划任务直接读本目录，勿移动） |
| `docs/` | 设计与规范文档 |
| `astro/public/supplier.json` | 机器可读供应商档案（由 `messages/en.json` 生成，守卫 `check-supplier-json.mjs` 保证不漂移） |
| `.context/` | 项目宪法、实证研究与状态追踪（见下） |

`dist/`、`site-urls.txt`、`node_modules/` 都是构建产物或本地状态，不入库。
`site-urls.txt` 每次构建由 `astro/scripts/generate-site-urls.mjs` 重写，`ops/seo` 从磁盘读它。

## 本地构建

```powershell
cd astro
npm ci          # 严格按 package-lock.json 安装（与 Netlify 一致）
npm run build   # 30 步 guard（frontmatter / llms / supplier-json / sitemap / hreflang / JSON-LD / 基线）
npm run dev     # 本地预览
```

构建要全绿才算通过：`✅ all checks passed`，产出 4,693 个 HTML 页面。
守卫失败先看 `ops/RUNBOOK.md`，不要直接改守卫。

## 每个 clone 装一次钩子

```powershell
git config core.hooksPath ops/seo/git-hooks
```

钩子只检查 **staged** 文件里的凭据、本机路径和联系方式；未安装时静默不生效。

## 项目宪法与实证研究

本项目遵循一份长期宪法与一套实证研究机制，入口在 `.context/`：

| 文件 | 作用 |
|---|---|
| `.context/principles.md` | **项目宪法**：设计原则、项目目标与衡量指标、实证研究流程、权限边界。改它要记日期与理由 |
| `.context/research/YYYY-MM-DD-<主题>.md` | 实证研究报告（固定六节：假设 / 已查证事实与证据 / 约束对设计的推翻 / 推断与未实测 / Pilot 设计 / 埋点指标） |
| `.context/task.md` | **当前任务**的状态源（属于正在进行的那个任务，由它自己维护） |
| `.context/tasks/<分支名>.md` | 并行任务各自的状态（不覆盖 `task.md`） |
| `.context/MEMORY.md` | 全体 agent 共享的长期教训，**只追加** |

规矩：新渠道、新需求先做低成本实证（查官方硬约束 → 小样本实测 → 记数据 → 再决定投入），
结论必须区分【已查证事实】/【逻辑推断】/【未实测假设】；未实测项不得写成承诺。
机器状态（凭据、目录成绩册）留在仓库外 `..\_machine\`。

## 约定

- 改动走分支推送到 `origin`，由 owner 合并；不直接改 `main`。
- 不在仓库根新建临时脚本或日志（历史遗留的 `verify_*.js` / `_build_*.log` 已清理）。
- 提交前 `git status` 应为空——构建不再弄脏工作区。

## AI 能力契约与机器可读发现层

官网向买家 AI Agent 提供四层自描述入口（全部由脚本生成、提交进仓库并由构建守卫锁定一致）：

| 产物 | 生成/同步脚本 | 内容定位 |
|---|---|---|
| `public/llms.txt` | `npm run generate:llms` | 策展链接索引（产品、服务、博客、`supplier.json`、发现层入口） |
| `dist/llms-full.txt`（构建后写入 `dist`，同时进 CDN） | `npm run generate:llms-full`（构建链在 `flatten-html` 后自动跑） | 单文件能力契约、实时 MCP 工具说明（当前 13 工具）与限流/隐私/审核边界、15 张公开规格卡 |
| `src/data/agent-contract.json` | `npm run sync:agent-contract`（从线上 MCP 实时抓取；显式带限速） | MCP 公开契约快照；日常 `npm run build` **不访问线上 MCP**，保证可重现 |
| `public/.well-known/{ard.json, ai-catalog.json, mcp-openapi.json, agents.json}` 与 `mcp/server-card.json` | 随 `generate:llms` 生成 | ARD 1.0 目录、SEP-2127 Server Card（Experimental）、OpenAPI 3.1、Wildcard v0.1.0 流程包装 |

关键业务守卫（均在 `npm run build` 链内）：

- `check-llms.mjs`：`llms.txt` 与 `llms-full.txt` 主域链接无 `/en/`、无尾斜杠且指向真实构建产物。
- `check-llms-format.mjs`：llms 标准结构、无裸 URL、链接去重、无模糊 `$` 区间与退役型号旧名、体量 80–500 KB、公开编码 `SKN005`/`SKN010` 与 10 工具关键字齐全。
- `check-business-schema.mjs`：15 个产品页无零售 Offer/价格/`award`，`model` 仅在有公开编码时出现（含 Alpha=SKN005、Venus=SKN010），核心页 Schema 类型与面包屑齐全。
- `check-agent-discovery.mjs`：ARD 双路径字节一致、URN/查询/metadata 规则、卡片 ≤100 字符、OpenAPI 与卡片端点一致、agents.json 引用可解析且写线索 flow 标注同意要求。

MCP 公开端点默认取已验证的 `https://ishine-mcp.netlify.app/mcp`。自定义域名 DNS 生效后，设置环境变量 `MCP_PUBLIC_ENDPOINT` 重跑生成器并提交产物，切勿在未握手验证前把未生效域名写进卡片。
