# 任务状态 · 项目宪法 + 实证研究 + 状态追踪机制

> **分支**：`chore/project-context-constitution`　**工作树**：仓库外机器目录 `../_machine/wt-context`（本机）
> **开始**：2026-12-29　**状态文件**：本文件（`chore/project-context-constitution.md`）
> **为什么不用 `.context/task.md`**：那份文件当前属于**另一个任务**（iShine 色彩主题规范 v2），
> 文件头自述「本文件是本任务的唯一状态源」。按业主指令「属于其它任务就绝对不要覆盖，也不要带进本次 commit」，
> 本任务状态改写在本文件；待业主决定是否把本项目提升为唯一任务后，再由业主显式指派迁移。
> `.context/MEMORY.md` 按其自身规则**只追加**，本轮已追加一条。
> **后续更新（2026-12-29）**：PR #190 已合并入 main（merge `7b40685d`）；本文件的状态更新由分支
> `chore/context-state-update` 补交（基于合并后的 main）。同期 main 还合入了另一路 agent 的 AI 契约与发现层工作
> （PR #191 / #192），宪法 `.context/principles.md` 已追加 §5，研究目录新增 2026-12-28 一份发现层报告。

## Goal

为 iShine 的 B2B Agent 可发现性工程建立「项目宪法 + 实证研究 + 状态追踪」三件套：
① 一份 `.context/principles.md` 项目宪法（设计原则 / 项目目标与衡量 / 实证研究流程，含具体业务口径而非口号）；
② 一份有真实证据的实证研究报告（本轮主题：免费 B2B 收录渠道盘点）；
③ README 指向宪法 + 任务状态可交接。
同时按业主指令**继续第六/七轮后的 loop**：免费优先、按欧美 / 人口大国 / GCC / 加拿大扫一遍高权重 B2B 渠道，
并把「卡在哪儿」变成可执行的业主待办。

## Expected behavior

- 任何新 agent 接手本项目时：读 `.context/principles.md`（为什么做、怎么衡量、什么不能做）→
  读 `.context/research/` 最近一份报告（已知的硬约束与踩过的坑）→ 读本文件（当前状态与待办）→ 即可开工。
- 每条对外结论都能区分【已查证事实（附来源/命令）】/【逻辑推断】/【未实测假设】；未实测项不被写成承诺。
- 每个渠道决策（收录/不收录/排队）都有一条证据支撑，且证据可复现（脚本在仓库外 scratch）。
- 业主不需要理解 MCP 协议就能执行待办：每条待办写明「在哪点、填什么、要多久」。

## Scope

| 范围 | 文件 |
|---|---|
| 新增 | `.context/principles.md` |
| 新增 | `.context/research/2026-12-29-free-b2b-listing-channels.md` |
| 新增 | `.context/tasks/chore-project-context-constitution.md`（本文件） |
| 修改 | `README.md`（结构表补 `.context/` 与 `supplier.json`；新增「项目宪法与实证研究」节；顺手更正两个已过时的实测数字） |
| 追加 | `.context/MEMORY.md`（只追加一条长期教训） |
| 不动 | `.context/task.md`（属其它任务）、`astro/` 站点代码、`docs/claims-evidence.md`、`ops/` |

## Constraints

- 不覆盖其它任务正在使用的 `.context/task.md`，不把它带进本次 commit。
- 提交内不得出现盘符绝对路径 / 凭据 / 个人隐私明文（`ops/seo/clean_check.py --staged` 须 0 命中）。
- 行尾保持仓库 CRLF；改动最小化，不做全文件格式化制造无关 diff。
- 不擅自推 `main`；只推分支并开 PR，由业主合并。
- 业主**无付费意愿**：付费方案只作为决策项摆出，不主动推进、不自动下单。
- 凭证类（短信验证码、法人手机号、账号密码、认主费）绝不代业主输入或转存。
- 实测优先于记忆：任何平台参数、robots 规则、目录收录状态都以当天的命令/接口返回为准。

## Acceptance criteria

1. `.context/principles.md` 存在且包含：三大核心技能模块（设计原则 / 项目目标与衡量 / 实证研究流程）、
   头部 Owner 与创建更新日期、「修改需记录日期与理由」的维护规则；项目目标已填入本项目真实业务口径与可测量指标；
   含 Single Source of Truth 分层与冲突裁定顺序、退役口径、三级标注要求、凭证权限边界、HITL 放权门槛。
2. `.context/research/2026-12-29-free-b2b-listing-channels.md` 存在且为固定六节结构，
   §2 的每条事实都带来源（URL / 实测命令 / 返回字段），§4 严格分开推断与未实测，§5 给出 1–2 天可完成的 Pilot。
3. `README.md` 指向宪法与研究目录，并说明运行/配置位置（不含任何真实密钥）。
4. 任务状态文件结构完整：Goal / Expected behavior / Scope / Constraints / Acceptance criteria /
   Explicit requirements vs assumptions / Decisions（含理由与 Superseded）/ State / Dead ends。
5. `python ops/seo/clean_check.py --staged` → 合计命中 0；`npm run build` → `✅ all checks passed`；
   推送后 `git ls-remote` 与本地 SHA 一致。

## Explicit requirements vs assumptions

**业主原话（不可改写为我的意思）**

- 建立「项目宪法 + 实证研究 + 状态追踪」机制并写入文件；槽位：项目名、一句话目标、核心业务目标（效率与转化 / 资产沉淀）、
  自动化演进偏好「初期 Human-in-the-loop」。
- 硬性底线四条：信息准确高于一切（未核实留 null 或标「未确认」，禁编造）；尊重现有仓库规则（先读 AGENTS.md 与 .gitignore、
  不覆盖在途文件、禁绝对路径与密钥明文）；最小侵入（保行尾与缩进、不擅推 main、提交要写清原因）；决策留痕（被推翻的标 Superseded）。
- 任务 2「针对当前项目最核心的一个需求」写第一份研究报告；任务 3 要先检查 `.context/task.md` 是否属于其它任务。
- 任务 4 汇报四件事：文件清单 / 3 条最重要事实约束及来源与影响 / 设计决策与被拒备选 / 需业主拍板清单。
- loop 指令：「优先让高权重 B2B 网站的 MCP 收录我司网址（免费，我没有付费意愿），其次寻找更高效的方式方法」；
  「欧美国家搂一遍、我们搂人口大国、GCC 地区、加拿大地区等等」；「你卡在哪儿了你可以寻求我的帮助」；
  「我们是长期工程与策略协作者」。

**我的假设（未经确认，供业主推翻）**

- A1｜「项目」指本仓库这一个 B2B 收录工程，而非整个 iShine 官网项目。
- A2｜最核心的需求 = 「让更多 B2B MCP/目录能查到我们」这件事本身，故第一份研究报告即以渠道盘点为题。
- A3｜报告日期取 Asia/Shanghai 的 2026-12-29（仓库既有文档口径；本机太平洋时区当日为 12-28 晚间）。
- A4｜宪法面向本仓库长期多 agent 协作，不是只服务本轮。
- A5｜「没有付费意愿」= 付费项只摆出决策、不推进；因此本轮不申请任何付费账号。
- A6｜README 里两个已过时的实测数字（14 步 guard / 3,433 页）顺手更正为实测值（30 步 / 4,693 页）。

## Decisions

| # | 决策 | 理由 | 被否决的备选 |
|---|---|---|---|
| D1 | 任务状态写 `.context/tasks/chore-project-context-constitution.md`，**不覆盖** `.context/task.md` | `task.md` 自述是色彩主题 v2 任务的唯一状态源；业主明令「属于其它任务绝不覆盖、也不带进本次 commit」 | 直接改写 `task.md`（违反业主指令，且会让另一个任务的交接信息丢失） |
| D2 | 宪法里把「**可读性优先于权重**」写成显式原则 | 实测推翻了业主原话里的「高权重优先」排序：Europages/Kompass/wlw 三家权重最高，但 robots.txt 对 `*` 组封杀档案页路径，挂牌对 AI Agent 零价值 | 保留「高权重优先」（会让业主的钱和时间花在爬不到的平台）；按折衷「权重与可读性各半」（仍会把预算花在死路上） |
| D3 | 研究报告固定六节 + 证据必须带来源/命令 | 业主明写「禁止拿记忆里的旧参数当事实」；本轮已有 3 处记忆被实测推翻的先例 | 写成一页结论（无法复核，也无法交接） |
| D4 | 只做「载荷生成 + 人工批量注册」，**不做自动注册脚本** | 自动批量注册多数平台违反其反垃圾条款，且会触发风控导致域名/邮箱被拉黑 | 写自动化注册机器人（风险高、收益低、可能连累主域邮箱） |
| D5 | 事实只写当天实测到的；平台状态全部标注实测日期 | 目录收录状态与 robots 规则会变，日期是这类事实唯一有效的限定 | 写「长期有效」的表述（下一个 agent 会当成现状） |
| D6 | 守卫命中时**改文档、不动守卫**：盘符路径改仓库相对写法，邮箱改为指向仓库内已公示的地址 | RUNBOOK §3 第 4 步允许为合法内容加三级白名单，但给 `.context/` 开白名单等于让该目录任何文件都能带那个邮箱；AGENTS.md 又要求「守卫失败先读 RUNBOOK，绝不改守卫来通过」。改文档后信息零损失（完整地址本就公示在 `astro/public/llms.txt`） | 在 `clean_check.py` 的 `PATH_VALUE_ALLOW` 里加 `.context/` 条目（用文档合规换守卫放宽，且盘符路径仍必须改文档） |

## State

### Done and verified

- [x] 实证：MCP 官方注册表扫 26 通用词（533 个服务器）+ 21 区域/平台词（37 个），逐个实测 `tools/list`；
      10 个目录的在库状态实测；12 个平台的 robots.txt `*` 组实测；5 个平台的注册摩擦实测。
- [x] 新收录推进：Reevol 收录请求已提交（`requestId = cmy86ex13000fli0wfsc2f4nm`），`resend_supplier_listing_code` 链路实测可用；
      Requstory 认领已发起（登录链接已发至公司公开联系邮箱（收件域名 `ishineco.com`，完整地址公示于 `astro/public/llms.txt`））。
- [x] 文件：`.context/principles.md`、`.context/research/2026-12-29-free-b2b-listing-channels.md`、本文件、
      `README.md` 更新、`.context/MEMORY.md` 追加一条。
- [x] 提交与验证：分支 `chore/project-context-constitution`，提交 `722b1995`，**PR #190 已合并入 main**（merge `7b40685d`）；
      `clean_check.py --staged` 合计命中 0；`npm run build` → ✅ all checks passed（htmlTotal 4693，与基线一致）；
      `git ls-remote` 核对远端 SHA 与本地 HEAD 一致。
      守卫首次命中 10 处（R1 盘符路径 7、R5 邮箱 3）时按 RUNBOOK「改文档、不动守卫」处理（D6）。

### Remaining & blockers

- **业主动作（3 件，约 10 分钟）**：① Requstory 点一次性登录链接并填 3 个字段（字段值见成果册 §2.2.1）；
  ② Reevol 的 6 位验证码（过期可重发）；③ 给 `iplmanufacturer.com` 补 MX（保留 `ishineco.com` 不动）。
- **业主决策**：是否批量注册 5 个免费平台（ExportersIndia / IndiaMART / TradeKey / Made-in-China 免费档 / Alibaba 免费号）——
  需业主手机号 OTP 与企业营业执照配合，属业主动作；本轮未自动推进。
- **Pilot 待跑**：P1 档案页可读性矩阵（12 平台各抓 1 个真实供应商页）、P3 提交一致性抽检、P4 买家命中复测。
- **未实测**：TradeKey / Gulfyp / CoolTrade 的 robots `*` 组（本机 WAF 拦截）；各平台档案页是否服务端渲染。
- **未建追踪**：目录页→询盘转化、买家 Agent 真实查询词分布（当前用自拟 6 词）。
- **PR 状态（2026-12-29 核实）**：#186（Hebe 冰触冷）、#187（产品页画廊）、#189（B2B 站点侧 supplier.json + 实体标识）、
  #190（本任务）**均已合并入 main**；main 已前进到 `65123ea6`（含 #191 / #192）。
- **下一轮新增战场（2026-12-29 实测）**：自家 MCP 已上线 `https://ishine-mcp.netlify.app/mcp`，
  现场 `tools/list` 返回 **14 个工具**（含 `submit_agent_feedback`），而 main 上那份发现层报告写的是 13
  → 工具数会随另一路 agent 推进而变，**任何时候都要现场 tools/list，不采信上一轮摘要**。
  配套发现层（`.well-known/agents.json`、`ard.json`、`ai-catalog.json`、`mcp-openapi.json`、
  `mcp/server-card.json`、`llms-full.txt`）已随 #192 入库。
  新动作候选：把自家 MCP 提交到 MCP 目录（mcp.so / smithery / glama / pulsemcp 等），
  让买家 Agent 除了「在 B2B 目录查供应商」之外，多一条「从 MCP 注册表直接拿到 iShine」的路 —— **本轮未实测，等业主拍板**。

### Blockers

- 无技术阻塞。唯一外部依赖是业主的三件动作与两个决策。

## Dead ends

| 尝试 | 为什么失败 / 改成了什么 |
|---|---|
| 用 `web_fetch` 串行抓 10 个平台首页测注册摩擦 | 撞 120 秒墙钟，且 4 家被 WAF 挑战页拦截 → 改为 PowerShell 带浏览器 UA、20 秒超时的短探针 |
| 只看平台首页的「免费/手机/执照」关键词就判断收录价值 | 首页与档案页是两回事；真正的判据是 robots.txt 对**档案页路径**的 `*` 组规则 → 改为直接实测 12 家 robots.txt |
| 沿用前五轮结论「认领必须用 @iplmanufacturer.com 邮箱」 | Requstory 实测接受任意可收信邮箱 → 结论精确化为「逐平台实测，不可互相推断」 |
| 沿用前五轮结论「ishineco.com 邮箱已失效」 | MX 实测正常（腾讯企业邮在收信），打不开的是网站 → 报告 §0 三处更正之一 |
| 试图用「该平台有 MCP」当作收录理由 | 欧美/印平台的 MCP 全部 401/402（Apify token / 付费） → 改为「档案页可被 agent 读到」+「自有索引免 key MCP」两条腿 |
| 直接覆盖 `.context/task.md` 写本任务状态 | 该文件属色彩主题 v2 任务 → 改为 `.context/tasks/<分支名>.md`（D1） |
| 构建在宿主机内存不足时反复 OOM | 机器 20:42 重启后桌面应用自动重启，提交额度占到 21–22 / 23.88 GB；站点 Astro 构建实测需 >2.5 GB 堆（1536 / 2048 / 2560 MB 三次全部 heap OOM），业主释放约 4 GB 后以 4 GB 堆跑绿 → 开工前先看内存，构建失败可能是宿主资源而非代码 |
