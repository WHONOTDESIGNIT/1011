# 任务状态：AI 能力契约、llms 与 Schema.org 及 MCP 发现层

分支：feat/ai-contract-llms-schema-ard　基线：origin/main `e0b6fa84`（含 PR #189 supplier.json 与 PR #190 宪法、PR #191 Wooden 改名）；线上 MCP 对齐目标为 13 工具实时契约

## Goal

让发起询盘的公司子 Agent 更高效、准确地理解 iShine 的结构化能力契约、服务条款边界与真实 MCP 工具边界；公开 Alpha=SKN005、Venus=SKN010，且官网静态文件、Schema.org 与已部署的 10 工具 MCP 不互相矛盾。

## Expected behavior

- `llms.txt` 为满分策展索引：唯一 H1 + blockquote + H2 链接分节、无裸 URL、无重复链接、全部链接对应真实构建产物；包含主体标识符、K222537 精确范围、ISO/MDSAP 未持有、公开编码、10 工具与价格边界、supplier.json 与第三方目录链接。
- `llms-full.txt` 一次读完：实时 13 工具完整契约（8 公开只读 + 1 公开写线索 + 1 凭 token 查状态 + 2 密钥写项目/改稿 + 1 密钥价格只读）、限流与 32KB 传输边界、Plan A 价格边界、MCP 直提申请与状态轮询闭环、Tier 3 手续费/抵扣/改稿规则、有状态线索隐私说明、12 月最新退换货条款、认证范围、15 张公开规格卡与清洗后正文摘选。
- Schema.org：15 个产品页 Product 无零售 Offer/price/award，公开编码写入 `model`（Alpha=SKN005、Venus=SKN010），name 与页面可见产品名一致；Organization 沿用 PR #189 工商主体与标识符；核心商业页有类型与面包屑。
- `.well-known/`：ARD 双路径字节一致、Server Card、OpenAPI、agents.json（4 条 flow，写入流明确需同意）互相指向真实端点。

## Scope

- 包含：官网 llms 生成器、llms-full 生成器、发现层生成器、Schema 模板改造、页脚可见认证句修正、`agent-contract.json` 契约快照、对应构建守卫、文档；仓库外 MCP 工程的公开编码与测试对齐（另由交接清单说明重新部署步骤）。
- 不包含：修改 MCP 审批/限流/存储业务逻辑；撤销网页 P9 模糊价格区间；修改 `supplier.json` 或 `en.json` 产品规格；配置自定义域名 DNS；向 main 直接 push 或合并。

## Constraints

- 遵守 `AGENTS.md` 与 `.context/principles.md`（含变更记录、Superseded 不删除、三级标注、分支任务文件不覆盖 `.context/task.md`）。
- 静态产品页保留 P9 指示性区间，但 AI 文件里不出现模糊美元区间数字；公开 MCP 工具零出厂价。
- 退役旧名不得出现在交付文案、llms、JSON-LD 中（守卫只保留对退役名的拦截检查）。
- 所有提交文本通过 `ops/seo/clean_check.py` 与无盘符规则。

## Acceptance criteria

1. 源级守卫全绿（主题、导航、认证一致性、FDA 措辞、`check-supplier-json.mjs`、`check-llms-specs.mjs`、`check-agent-discovery.mjs`）。
2. 官方 schema AJV 校验 + 负向用例 + ARD 官方离线脚本全部通过。
3. `npm run build` 全绿（`✅ all checks passed`），新增 `check-llms-format.mjs`、`check-business-schema.mjs`、`check-agent-discovery.mjs` 构建后通过，工作区构建后无意外脏文件。
4. MCP 工程 `npm run build` 与 `npm test` 通过（离线内存/Mock）。

## Explicit requirements vs assumptions

- 业主明确指令：公开 Alpha=SKN005、Venus=SKN010；认可给买家子 Agent 的推荐入口；按协作者方案全权执行（减少黑话与选项）。
- 已查证事实（21:44 实测）：线上 MCP 已返回 13 工具及 Alpha=`SKN005`、Venus=`SKN010` 编码，MCP 无需业主再次部署；仅官网需合并 PR 分支部署后公开 llms / `.well-known` URL 才可访问。

## Decisions（含 Superseded）

- **公开 SKN005 / SKN010**（2026-12-28 21:16）Superseded 早前「隐藏两个编码、任何输出不得出现」规则。编码公开不改变 K222537 覆盖清单。
- **对齐 13 工具有状态 MCP（当前线上 `tools/list`）** Superseded 早前「8 工具、纯只读无状态、只能邮件申请 Key」及中途「10 工具」快照；工具数量在生成器与守卫里动态读取契约数组。
- **保留 PR #189 Organization `name` 工商全称与 `supplier.json`**，不整文件覆盖 PR #189/#190/#191 改动；Product.name 用页面可见名（Wooden 页面 H1 为 `Wooden IPL`，ItemList 名称取契约干净名规避其它语种菜单未译旧名）。
- **`agents.json` 定位**为可选便利包装层；主发现入口为 ARD + llms.txt + 直接 MCP `tools/list`。

## State

- 已完成：MCP 源码公开编码与测试更新并通过离线测试；基于最新 main 干净克隆完成契约同步（10 工具、800ms 间隔无限流报错）、llms.txt / 发现层生成、Schema 与 22 语种页脚修正、官方 AJV + 官方 ARD 脚本 + clean_check 正反测试通过。
- 构建与导出验证记录见本文件末尾补充或交付交接清单。

## Dead ends

- **在旧 main（`4c460830`）快照上打 8 工具补丁**：环境在会话期间被另一路 agent 升级到 10 工具有状态版并推进 main 到 `e0b6fa84`（PR #189–#191）。教训：交付前必须重新查 GitHub `main` ref 与线上 `tools/list`，整文件覆盖会冲掉他人的 `check-supplier-json` 与宪法内容。
- **并行连发 15 个 `get_product` 抓取线上 MCP**：撞 8 次/5s 突发限流返回 429 非 JSON 响应。修法：串行 800ms 间隔 + 429 `Retry-After` 退避 + 先查 `res.ok`。
- **ARD schema 包装直接 compile 顶层**：`ard-entry.schema.json` 与 `mcpcard-schema.json` 顶层只有 `$defs`，直接编译顶层变成无约束空 schema（正向假通过、负向抓不出）。修法：显式注册 schema 后引用 `#/$defs/ArdManifest`、`#/$defs/ArdEntry`、`#/$defs/ServerCard`，并跑负向用例确认。
- **目录页 ItemList 用 `t(locale, product.nameKey)`**：部分语种把 Wooden 本地化成含退役旧名的词，触发 JSON-LD 卫生检查。修法：目录 ItemList 名称统一用契约干净名回退 `t(...)`。
- **语言包整文件 JSON.stringify**：会破坏原文件缩进/换行与未授权 diff。修法：只对精确 JSON 字符串字面量做计数替换并回读解析验证。
- **并发 Astro 构建抢内存**：同机多路构建曾导致系统虚拟内存耗尽、构建进程异常退出。修法：跑构建前检查其它 `astro.js` 构建进程与可用提交内存（≥5 GB），并提醒业主构建期间不要关闭宿主窗口。
