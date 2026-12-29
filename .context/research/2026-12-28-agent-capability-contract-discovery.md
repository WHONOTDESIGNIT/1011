# 实证研究报告：llms.txt / llms-full.txt / Schema.org 与 MCP 发现层能力契约

日期：2026-12-28　分支：feat/ai-contract-llms-schema-ard　作者：长期工程协作 agent
关联裁定：业主 2026-12-28 指令（公开 Alpha=SKN005、Venus=SKN010；认可给买家子 Agent 的推荐入口；对齐已部署 MCP）。

## 1. 待验证的问题与假设

1. 已上线 MCP 到底是「纯只读无状态 8 工具」还是已升级？llms.txt / llms-full.txt 能否在不泄露工厂价的前提下一次讲清全部工具边界？
2. ARD（Agent Resource Discovery）、MCP Server Card、Wildcard agents.json 的官方硬约束是什么？能否让发现文件指向真实可调用的 MCP 入口且不伪造能力声明？
3. 业主新裁定公开 SKN005 / SKN010 后，如何避免「编码公开」被买家 Agent 误读为「K222537 覆盖范围扩大」？

## 2. 已查证事实与证据

### 2.1 线上 MCP 实测（【已查证事实】）

- 端点 `https://ishine-mcp.netlify.app/mcp`：`initialize` 返回 HTTP 200，`serverInfo` = `{ name: "ishine-ipl-manufacturer-mcp", version: "0.2.0" }`，协商协议 `2025-06-18`。
- `tools/list` 在本任务早期实测为 10 个工具，21:40 复测已升级为 **13 个工具**（本报告与生成物以最新 13 工具为准）：
  - 7 个公开只读工具（`annotations.readOnlyHint=true`）：`list_products`、`get_product`、`get_order_terms`、`get_return_policy`、`get_certifications`、`get_company_profile`、`get_pricing_access_guide`。
  - `submit_pricing_application`（新增）：`readOnlyHint=false`、`idempotentHint=true`、`openWorldHint=true`。
  - `check_application_status`（新增）：`readOnlyHint=true`，必填 `application_id` + `claim_token`。
  - `get_custom_project_guide`（21:40 线上实测新增）：公开只读工具（`readOnlyHint=true`），返回 Tier 3 PI 参数、买家承担手续费（银行转账 USD 30/笔、PayPal 5%、信用卡 4.5%）、样品单抵扣（≤USD 200 全额 / >USD 200 最多抵 USD 200 抵扣下一笔 ≥1,000 台大货，credit note 非现金退款）与改稿 A/B 循环规则。
  - `submit_custom_project_brief`、`submit_mockup_revision`（21:40 线上实测新增）：**需有效价格 Key（HTTP header）的写工具**（`readOnlyHint=false`、`idempotentHint=false`），写入 PI/项目或改稿记录并邮件通知 iShine 团队；严禁未经买家明确指示或编造收件信息调用。
  - `get_factory_pricing`：只读但需 HTTP header Key；无 Key 调用实测返回 `authorized: false`、`error_code: "PRICING_ACCESS_KEY_REQUIRED"`，零价格数字。
- 源码核对（MCP 工程 `src/leads/service.ts`、`src/security/mcpGuard.ts`，本次仅修改公开编码相关字段，预审逻辑保持原样）：
  - 线索写入 Netlify Blobs（`ishine-mcp-leads`），邮箱 SHA-256 索引去重，claim/review token 存哈希，IP 哈希限流；通过 SMTP 发信给 Maurice。
  - 首次成功才返回 `claim_token`（`ct_` + 48 位 hex）；同邮箱 pending/approved 去重时返回 `already_exists: true` 且不重发 token。人工审核通常 1–2 个工作日，不保证批准。
  - `check_application_status` 支持 `pending_review` / `approved` / `rejected` / `key_revoked` / `not_found`；approved 返回 `pricing_api_key` 与 header 配置说明并邮件发给买家。
  - 限流与传输上限（实测 + 源码）：匿名 `tools/call` 突发 8 次/5s、持续 30 次/60s；元请求 30/min；有 Key 150/60s；单请求 body 上限 32 KB（32,768 字符）；单字符串参数上限 200 字符（覆盖 zod 的 500 声明，故文案建议 ≤190 字符）；新申请 4 个/IP/小时；429 带 `Retry-After`。本次同步脚本曾因并发连发触发 429 非 JSON 响应，加入 800ms 间隔 + 429 退避后 15 个型号完整抓取成功。
- 最新退换货工具返回 `last_updated` 为 December 2026，`must_know` 4 条、`key_facts` 8 条：B2B 确认缺陷走下一单赠整套新机且 iShine 不承担国际运费；其它 RMA 退货由买家安排退货运费；无旧非质量手续费；退款在检查完成后 10 个工作日内处理。早前旧静态页运费口径在 llms-full.txt 1.8 已改为直接渲染最新 `must_know` 与 `key_facts`。

### 2.2 上游官方规范（【已查证事实】，来源为本会话工具实际抓取的官方仓库与 schema 文件）

- **llms.txt / llms-full.txt**：llmstxt.org 约定 H1 + blockquote + H2 链接列表；`llms-full.txt` 无严格官方 schema，作为纯文本全文读物托管在静态 CDN（不受 MCP 32 KB 响应上限约束，本文件约 230 KB）。
- **ARD v1.0**（https://github.com/ards-project/ard-spec）：
  - `/.well-known/ard.json` 与 `/.well-known/ai-catalog.json` 消费端都会抓且内容需一致，`rel="ard"` 与 `rel="ai-catalog"` 均有效，媒体类型 `application/ai-catalog+json`，`robots.txt` 支持 `Agentmap:`。
  - `urn:air:` 后 2–3 段冒号分隔组件；`url` 与 `data` 二选一；`metadata` 值仅标量；`representativeQueries` 2–5 条；无真实签名凭据时不写 `trustManifest` / `trustManifests`。
- **MCP Server Card**（https://github.com/modelcontextprotocol/ext-server-card，跟踪 SEP-2127）：
  - 状态为 **Experimental（实验性扩展，非正式核心规范）**；`$schema` 精确值 `https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json`；定义位于 `$defs.ServerCard`，`description` `maxLength: 100`，`name` 反向域名正则；刻意不含 `tools` / `capabilities` 字段，运行时以 `tools/list` 为准。
- **Wildcard agents.json**（https://github.com/wild-card-ai/agents-json，v0.1.0）：
  - OpenAPI-flow 包装规范；`fields.parameters[]` 项仅允许 `{name, description, required, type}`（禁 `default`）；`links` 为 `{origin:{actionId,fieldPath}, target:{actionId,fieldPath}}`；action 需 `id/sourceId/operationId`，自定义扩展键（如 `mcpTool`、`jsonRpcBody`）被 schema 允许。

### 2.3 本地与离线验证结果（【已查证事实】）

- AJV 2020-12 严格校验 `ArdManifest` 与 `ArdEntry`（`ard-entry.schema.json`）通过；AJV 校验 `$defs.ServerCard`（`mcpcard-schema.json`）通过；AJV draft-07 校验 Wildcard `agents.json` 通过。
- 负向用例全部被拒：Server Card 120 字符 description、ARD 同时给 `url` + `data`、Wildcard 参数夹带 `default`。自有守卫另对 4 段 URN、伪造 trustManifest、假 operationId、OpenAPI URL 与卡片 remote 不一致做拦截。
- ARD 官方离线脚本 `conformance-test manifest` 返回 `CONFORMANCE STATUS: PASS`（0 critical errors，0 warnings，exit 0；本机 Python 无 `jsonschema` 时脚本跳过 Python 侧 schema 子项，schema 校验已由 AJV 全覆盖）。

## 3. 技术约束对设计的推翻与修正

1. **推翻「MCP 无状态、只能邮件申请」假设**（Superseded）：llms-full.txt 1.5/1.6、OpenAPI 描述、agents.json flow 全部改为 MCP 直提 + 状态查询的真实闭环，并明确标注写线索副作用、持久化存储、去重与人工审核边界。
2. **推翻「MCP 可作为 llms-full.txt 传输通道」假设**：llms-full.txt 约 230 KB > MCP 32 KB body 上限，必须放官网静态 CDN（`https://iplmanufacturer.com/llms-full.txt`），MCP 只承担结构化小载荷查询与预审。
3. **推翻「公开编码可顺带扩大 K222537 宣称」风险**：Alpha 改为 `SKN005` 公开且 K222537 平台级覆盖；Venus 公开 `SKN010` 但 `fda_510k.cleared_under_k222537` 保持 `false`，未加入 `covered_models`。llms.txt、llms-full.txt、MCP instructions、Schema 守卫均写明「编码公开 ≠ 认证范围扩大」。
4. **发现层与官网 Schema 融合 PR #189 / PR #190**：保留 PR #189 的 `SeoHead.astro` Organization 实体口径与 `supplier.json` 守卫，仅追加 ARD `<link>`；`llms.txt` 同时满足 `check-supplier-json.mjs` 的付款方式、标识符、目录链接和 `indicative unit-price range` 要求。官网 22 语种页脚两处 `certInfo`/`certLine1` 残留的「仍持有 ISO/MDSAP」尾句统一改为本地化「未持有+搬迁原因+不承诺日期」，并通过全部 23 语言包认证一致性守卫。
5. **修正基线陈旧守卫标签**：`check-llms-specs.mjs` 基线映射仍写 `Sapphire IPL`（venus）与已退役旧名（wooden），导致对当前 `llms.txt` 误报。仅将查找标签校准为现行 `Venus IPL` 与 `Wooden`，规格数值比对与 Fitzpatrick 断言一条未删；`check-llms.mjs` 扩展为同时校验 `llms-full.txt` 链接存在性（收紧而非放宽）。

## 4. 推断与未实测项

- 【逻辑推断】买家子 Agent 若支持 llms.txt 或 ARD 抓取，结构化契约能减少错引旧价格、旧 ISO 状态与错误型号名的概率；但模型行为受宿主系统提示词影响，不能保证每个 Agent 都遵守 llms-full.txt 优先级声明。
- 【未实测假设】Server Card 为 Experimental 规范，主流 MCP 客户端**自动读取** `/.well-known/mcp/server-card.json` 或 `<link rel="ard">` 的行为未逐一实测；当前可靠路径仍是客户端直接配置 MCP URL 后执行 `initialize` + `tools/list`。
- 【未实测假设】ARD 注册表（publisher/aggregator）是否收录 `urn:air:iplmanufacturer.com:ishine-b2b:mcp` 未提交、未实测；带 `publisher` 域名标识但未附签名 `trustManifests` 的条目能否通过严格联邦注册表审核未知。本工程只做**站点自描述层**，不宣称已进入任何官方注册表。
- 【未实测假设】Wildcard `agents.json` 的 OpenAPI-flow 映射由 Agent 宿主（如支持该规范的 bridge）执行，普通通用 LLM 仅读文件不会自动按 `links` 编排调用；`mcpTool` / `jsonRpcBody` 为本工程自定义提示字段，不属于 Wildcard 官方语义。
- 【未实测假设】自定义域名 `mcp.iplmanufacturer.com` 截至 20:58 实测仍 DNS `ENOTFOUND`；因此所有卡片、OpenAPI、agents.json 与 llms 文件统一指向实测 200 的 `https://ishine-mcp.netlify.app/mcp`。未来子域生效后只需改 `MCP_PUBLIC_ENDPOINT` 重新生成并重跑构建守卫。
- 21:24 写入 MCP 源码的公开编码改动已被线上部署包含（另一路部署于 21:38 上线 13 工具时一并生效）：21:44 复测线上 `get_product(model="SKN005")` 返回 `found: true, slug: alpha, platform_code: "SKN005"`，`get_product(model="SKN010")` 返回 `slug: venus, platform_code: "SKN010", cleared_under_k222537: false`，线上 `covered_models` 已含 `SKN005 (Alpha, covered at platform level under K222537)`。最终 `agent-contract.json` 的 `provenanceNotes` 为空、`liveCodesAtSync` 为真实线上值，无需业主再手动重新部署 MCP。

## 5. 最小实证实验设计（Pilot）

1. MCP 侧已完成线上验证（13 工具 + SKN005/SKN010 可检索）。官网 PR 合并部署后，抓取生产 `/llms.txt`、`/llms-full.txt`、`/.well-known/ard.json`、`/ai-catalog.json`、`/mcp/server-card.json`、`/mcp-openapi.json`、`/agents.json`、`/supplier.json`，确认 HTTP 200、Content-Type 与 CORS 头符合 `_headers`，且 `ard.json` 与 `ai-catalog.json` 字节一致。
2. 用真实买家子 Agent（例如支持 MCP 的主流客户端）配置 `https://ishine-mcp.netlify.app/mcp`，跑 5 条代表性预审提问（Lumi 2 参数、K222537 范围含 SKN005/不含 SKN010、ISO 状态、B2B 换货运费、价格申请方式），核对答案与 llms-full.txt Part 1 一致且零出厂价泄漏。
3. 在 Maurice 明确知情并人工确认样本数据后，跑 1 次真实端到端 Pilot（或由买家本人提交，Tier 3 两个写工具仅在持有 Key 且有真实定制需求时再验）：`submit_pricing_application` → 保存一次性 `claim_token` → Maurice 后台审批 → `check_application_status` 取回 Key → HTTP header 调 `get_factory_pricing`。测试线索事后由 Maurice 清理，验证存储与邮件链路。
4. 自定义子域 DNS 配好后，设 `MCP_PUBLIC_ENDPOINT` 重跑生成器，再实测新端点握手通过后切换公开入口。

## 6. 建议埋点与衡量指标

- 现有状态【已查证事实】：MCP 已在 Netlify Blobs 存申请记录、邮箱哈希去重索引与 IP 限流计数；后台支持查看申请与导出 CSV。但**工具级调用行为日志（哪个 flow 被哪个 buyer agent 调了几次、429 次数、查询延迟）尚无聚合审计表**。
- 建议埋点（不在静态 llms 里承诺已上线）：对 `tools/call` 记录脱敏聚合指标（工具名、是否授权、HTTP 状态码、响应耗时、是否触发限流、按日聚合的 UV 哈希），不记录明文 claim_token 与 Key。
- 指标与目标（逻辑推断目标，非既有事实）：
  - 发现文件可用率：生产 8 个机器可读入口 HTTP 200 率 = 100%（每次部署后自动检查）。
  - 预审准确率：Pilot 固定 10 问中，K222537 范围 / ISO 未持有 / 价格边界三项关键事实错误率 = 0。
  - 预审转化：从公开只读工具调用 → `submit_pricing_application` 真实提交（含人工去重后）→ Key 审批通过率的漏斗比例，按月记录。
  - 限流健康度：正常买家 Agent 遇到的 429 比例 < 1%（若偏高，检查 llms-full.txt 中的间隔建议是否被执行）。
