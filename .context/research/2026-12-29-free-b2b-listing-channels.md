# 免费 B2B 收录渠道盘点：欧美 / 人口大国 / GCC / 加拿大

> **日期**：2026-12-29（Asia/Shanghai；本机太平洋时区为 2026-12-28 晚间）
> **作者**：本仓库根会话 agent　**关联宪法**：`.context/principles.md` §3
> **触发问题**：业主要求「持续 loop，优先让高权重 B2B 网站的 MCP 收录我司网址（免费），
> 其次寻找更高效的方式方法；欧美国家搂一遍、我们搂人口大国、GCC 地区、加拿大地区等等」。

---

## 1. 待验证的问题与假设

把「让更多 B2B MCP 抓到我们」拆成六个必须成立的假设：

| # | 假设 | 为什么必须先验 |
|---|---|---|
| H1 | 在「高权重」B2B 目录挂牌后，买家 Agent 就能查到我们 | 权重 ≠ 可被抓。若档案页被 robots 屏蔽，挂牌等于白做 |
| H2 | 该目录存在可查询的 MCP，所以值得收录 | 实测发现平台侧 MCP 几乎全部要 token/付费，假设可能不成立 |
| H3 | 免费目录能建立一份「可被读到」的档案页 | 有些平台把免费档的档案页单独屏蔽，付费与可见性可能绑定 |
| H4 | 免费渠道的通用门槛是业主的手机号验证码 + 企业邮箱，一次批量可解锁多个平台 | 若各平台门槛各异，业主就要被反复打断，逐个做效率最低 |
| H5 | 我们在各目标目录的「在库/不在库」可用其公开搜索接口判定 | 漏判在库状态 = 重复提交 = 触发「可能已收录」拦截 |
| H6 | 自家站点是目录审核的一手材料；站点机器可读性直接决定收录能否上线 | 决定我们该把力气花在「填表」还是「把官网变成可核对的事实源」 |

---

## 2. 已查证事实与证据

### 2.1 MCP 侧盘点（方法与规模）

- 方法：MCP 官方注册表搜索 API `https://registry.modelcontextprotocol.io/v0/servers?search=<kw>&limit=100`，
  26 个通用关键词 → **533 个不重复服务器**；再以 21 个区域/平台关键词（europages / thomasnet / indiamart /
  tradekey / kompass / wlw / gulfyp / exportersindia / dhgate / alibaba / 1688 / made-in-china / importyeti /
  panjiva / volza / importgenius / customs / bill of lading …）扫出 **37 个**平台相关服务器，逐个实测 `tools/list`。
- **【已查证】区域平台的 MCP 层几乎全部要钱或要 token**：
  `com.mambabuilt/mcp-europages-suppliers` → HTTP **401**；`io.github.datadmon/importyeti-scraper` → HTTP **401**（描述写明 $2/1k）；
  `io.github.Evozim/alibaba-supplier-intel-mcp` → HTTP **402**；全部 Apify 系 1688/MiC scraper → **401**（需 Apify token）。
  → **H2 不成立（对欧美/印平台）**。
- **【已查证】免费可用的 MCP 只有两类**：`https://gateway.pipeworx.io/made-in-china/mcp`（Made-in-China，免 key）、
  以及我们已建立的自有索引（Reevol / Requstory / BeaconMFG / OpenFirmList）。
- **【已查证】海关/贸易数据类 MCP 查不到供应商档**：扫出的 customs 类 MCP 绝大多数是**关税计算器**
  （TARIC/HTS/EORI/CBAM），不是供应商索引；实体网格与 ImportYeti 类需要 key。

### 2.2 关键约束：档案页路径是否允许 AI 爬虫读取（robots.txt 实测）

这是本轮最硬的一条证据 —— 它把「高权重」与「有效收录」分开了。
实测方式：`Invoke-WebRequest https://<host>/robots.txt`，取 `User-agent: *` 组全文。

| 平台 | 地区 | robots.txt 对 `*` 组 | 档案页可被通用爬虫读取？ |
|---|---|---|---|
| **europages.co.uk** | 欧洲 | `User-agent: *` → **`Disallow: /`**（2,762 B） | ❌ **全站封杀** |
| **kompass.com** | 欧洲 | `User-agent: *` → `Disallow: /c/`（958 B）；Kompass 公司档案路径即 `/c/<slug>/` | ❌ **档案页封杀** |
| **www.wlw.de** | 德国 | `User-agent: *` → **`Disallow: /`**（2,051 B） | ❌ **全站封杀** |
| **www.made-in-china.com** | 中国/全球 | `User-agent: *` 组**无任何 Disallow** | ✅ 允许 |
| **www.exportersindia.com** | 印度/全球 | 仅封内部路径（`/misc/`、`/report/`、`/amp/`…），但**含 `Disallow: /view_free_member_mobile.php`** | ⚠️ 桌面档案页允许，**免费档的移动版档案页被单独屏蔽** |
| **dir.indiamart.com** | 印度 | 封 `/cgi/`、`/temp/`、`/stats/`、`/foreignexporters/` 等 | ✅ 档案页允许 |
| **seller.indiamart.com** | 印度 | 封 `/companyprofile/`（这是卖家后台，不是公开档案页） | ✅ 公开档案页在 `dir.` 域，允许 |
| **supplier.alibaba.com** | 中国/全球 | 仅封 `/services/`、`/tags/`、`/content/searchList.htm` | ✅ 允许 |
| **www.dhgate.com** | 全球 | 封 `/search.do`、`/dcp/`、`/mydhgate/` 等 | ✅ 允许 |
| **source.reevol.com** | 全球（自有索引） | `Allow: /`，封 `/api/`、`/account/`、`/admin/`、`/claim/verify/`、`/search?`、`/*?supplier=`；**Crawl-delay: 5** | ✅ 供应商页允许 |
| **requstory.com** | 全球（自有索引） | `*` 仅封 `/api/`、`/admin`、`/unsubscribe`、`/go/`；**显式列出 GPTBot / OAI-SearchBot / ChatGPT-User / ClaudeBot / Claude-SearchBot / Claude-User** | ✅ 供应商页允许，**AI 爬虫被点名欢迎** |
| www.tradekey.com | 全球 | 本机两次抓取被 WAF 挡（一次 WebException） | ❓ **未实测** |
| www.gulfyp.com / www.cooltrade.ca | GCC / 加拿大 | 本机 fetch failed（WAF） | ❓ **未实测** |

### 2.3 注册摩擦实测（首页/入驻页关键词命中）

| 平台 | HTTP | 字节 | 命中关键词 | 判定 |
|---|---|---|---|---|
| ExportersIndia | 200 | 299,798 | free_listing, phone, paid | 有免费挂牌入口，但要手机 |
| IndiaMART（seller 域） | 200 | 43,652 | 标题即「Sell on IndiaMART · **Free Registration**」 | 免费注册，要手机 |
| TradeKey | 200 | 277,865 | phone, paid | 会员制 upsell，要手机 |
| Alibaba（supplier 域） | 200 | 58,160 | phone | 入口要手机 + 企业认证 |
| Made-in-China / Gulfyp / Kompass / Europages | WAF / 202 | — | — | **未实测**（本机被挑战页拦截） |

### 2.4 在库状态实测（我们到底在不在这些库里）

| 目标 | 探测方式 | 结果 |
|---|---|---|
| Made-in-China（免 key，pipeworx MCP） | 三个查询式：iShine / 爱诗恩 / Shenzhen iShine Technology | 命中供应商 2 / 7 / 23 家，**iShine 类供应商 0 家** → **未收录** |
| Reevol Source | `search_suppliers('iShine')` | 返回福建艾尚化妆品、ishine-trade.co.uk → **未收录** |
| Reevol Source | `match_suppliers_by_brief`（IPL OEM 简报） | 首位是深圳市万美特科技有限公司 → **未收录** |
| Requstory | `get_supplier('iplmanufacturer.com')` / `('ishineco.com')` | 「No supplier with that website in the Index.」→ **未收录** |
| BeaconMFG | `lookup_uscc('91440300MA5GW6335H')` | `found:false`、`checksum_ok:true`、`index_records:829846`、`index_coverage:0.798`、`index_generated_at:2026-12-24` → **不在其工商名录** |
| matilogistics | `find_company('Shenzhen iShine Technology')` | `companies: []` → 未收录 |
| SupplySlate | `search_suppliers(q='IPL')` | `count: 0` → 未收录 |
| ForthSource | 5 个查询式（iShine / iplmanufacturer / IPL hair removal device / ipl / 域名） | 全部 `total_matches: 0` → 未收录（其库来自 Alibaba/AliExpress/MiC/DHgate 挂牌） |

### 2.5 写入面与门槛实测

- **Reevol Source 有真正的写入工具**：`request_supplier_listing(companyName, website, email, country, mainProducts,
  hsCodes, contactName, note, locale)` → `verify_supplier_listing(requestId, code)` → `resend_supplier_listing_code(requestId)`。
  平台规则原文：验证码发到 `email`；公司邮箱最好，AI agent 自有邮箱亦可；免费公共邮箱不收。
  **已提交**：`requestId = cmy86ex13000fli0wfsc2f4nm`；`resend` 实测返回 `{"ok":true,"message":"A new 6-digit code was emailed."}`。
- **Requstory 的域名校验并不强制**：认领弹窗写「Sign in with your work email at iplmanufacturer.com」，
  但填入 公司公开联系邮箱（收件域名 `ishineco.com`，完整地址公示于 `astro/public/llms.txt`）被接受，页面回「Check your inbox: we sent a sign-in link to <our public contact mailbox>.
  It works once, for 15 minutes.」→ **前五轮把它列为硬门槛是误判**。（引文中的收件地址以 `<our public contact mailbox>` 代指，完整地址公示于 `astro/public/llms.txt`）
- **DNS 实测**：`ishineco.com` MX = `mxbiz1.qq.com`(5) / `mxbiz2.qq.com`(10)，SPF `include:spf.mail.qq.com` → 正常收信；
  `iplmanufacturer.com` **无 MX**（NS 为 dns1-4.p01.nsone.net）→ 收不到邮件。
- **USCC 不缺**：`91440300MA5GW6335H` 已公示在 `llms.txt`「Entity & branding」，BeaconMFG 认领前置因此少一项。
- **zovo supplier-list 有 `supplier_add`**，但免费档上限是 **0 家**（Pro $39），且匿名 token 30 天过期 → 不是可持续的免费位。

---

## 3. 技术约束对设计的推翻与修正

| # | 原本的直觉方案 | 撞上的硬约束 | 修正后的方案 |
|---|---|---|---|
| C1 | 按「权重高」排序先做 Europages、Kompass、wlw（欧洲高权重） | 三家 robots.txt 对 `*` 组 **`Disallow: /` 或封档案页路径**（§2.2） | **可读性优先于权重**：这三家从目标清单剔除。收录价值 = 档案页能否被任意 agent 读到，而非平台流量 |
| C2 | 把「该平台有 MCP」当作收录理由 | 欧美/印平台的 MCP 全部 401/402 付费（§2.1） | 两条腿：① **能被 web fetch 型 agent 读到**的公开档案页（覆盖所有 LLM 与通用爬虫）；② **自有索引的免 key MCP**（Reevol / Requstory / BeaconMFG / OpenFirmList）。平台 MCP 只是付费加速器，不是前提 |
| C3 | 逐个平台零散做，业主随时被叫一次 | 手机号 OTP 是免费平台的通用门槛（ExportersIndia / IndiaMART / TradeKey / Alibaba 均命中 `phone`） | 改成**业主一次性批量**：把 5 个平台的注册+提交压进同一个 30–60 分钟窗口，Agent 预先把每个平台的载荷备好 |
| C4 | 「认领必须用 @iplmanufacturer.com 邮箱」 | Requstory 实测接受任意可收信邮箱（§2.5） | 精确化：邮箱规则**逐平台不同、不可互相推断**。Requstory 可用现有邮箱；OpenFirmList 认领仍要求自有域名邮箱 → 给 `iplmanufacturer.com` 补 MX（不是换收件域名） |
| C5 | BeaconMFG 认领还要补一份 USCC | USCC 早已公示在自家 llms.txt | 前置从 3 项减到 2 项：只剩法人手机号与认主费 |
| C6 | 精力全部投在「填表」 | 目录审核读的是官网：Reevol 的审核是「automated check of the website and products」；Requstory 的 AI 买家只读 robots 允许的页面 | 先把官网变成可核对的事实源（`supplier.json` + `llms.txt` v2.20 + 四方守卫），再做逐平台提交。已落地为 PR #189 |

**由此得到的渠道排序（免费优先）**：

1. **自有索引 MCP（免 key、免付费、AI 爬虫点名欢迎）**：Requstory、Reevol、OpenFirmList、BeaconMFG —— 已在途。
2. **档案页允许被读 + 有免费档的公共平台**：Made-in-China（免费基础档）、ExportersIndia、IndiaMART、DHgate、Alibaba（免费账号）。
3. **需业主批量手机验证**：ExportersIndia / IndiaMART / TradeKey / Alibaba / Made-in-China（各 30–60 分钟一次性做完）。
4. **本轮剔除（robots 封杀档案页）**：Europages、Kompass、wlw —— 不投入。
5. **付费项（业主暂无付费意愿，暂缓）**：BeaconMFG 认主费、Made-in-China 黄金会员、Alibaba 企业认证增值包。

---

## 4. 推断与未实测项（严格分开）

### 4.1 合理推断（尚未直接验证，但有支撑证据）

- 【推断】Made-in-China 的公司档案页可被抓取：`User-agent: *` 组无 Disallow，且档案页路径未在禁止列表。
  支撑：robots.txt 全文（2,172 B）。**未验证**：档案页是否为服务端渲染（本报告未实际抓取某供应商档案页看正文）。
- 【推断】ExportersIndia 免费档在移动搜索与 AI 摘要里的可见度低于付费档：`Disallow: /view_free_member_mobile.php`
  单独屏蔽了免费会员档案页的移动渲染。**未验证**：同一公司两种档位的实际索引差异。
- 【推断】自建索引（Reevol / Requstory）对买家 Agent 的价值高于公共目录：它们免 key、显式允许 AI 爬虫、
  且档案由我们直接填写与维护。**未验证**：真实询盘转化（无追踪数据）。

### 4.2 未实测项（严禁当作结论使用）

- TradeKey、Gulfyp、CoolTrade 的 robots.txt `*` 组（本机被 WAF 拦，两次尝试均失败）。
- Made-in-China、Gulfyp、Kompass、Europages 的注册页实际字段要求（WAF / 202 挑战页）。
- 各平台档案页是否服务端渲染（JS 壳）—— 这决定 web fetch 型 agent 能否读到正文，**必须在 Pilot P1 里逐个实测**。
- 买家 Agent 的真实查询词分布：目前用的是自拟词集（6 个），不是真实日志。
- 任何平台的「收录后多久被收录进其自身搜索」—— 无历史数据。

---

## 5. 最小实证实验设计（Pilot）

目标：不建库、不付费，1–2 天内把「哪些免费渠道值得投」从推断变成事实。

| # | 实验 | 对象 | 步骤 | 通过 / 淘汰标准 |
|---|---|---|---|---|
| **P1** | 档案页可读性矩阵（半天，零成本） | 12 个候选平台的真实供应商档案页（不是首页） | 每家抓 1 个同类目供应商页，记录：HTTP 状态、是否 JS 壳、`robots.txt` 是否允许该路径、裸 fetch 能否读到公司名/地址/主产品 | **通过** = 无 JS 即可读到正文且 robots 允许；**淘汰** = robots 封该路径 或 必须执行 JS |
| **P2** | 业主一次性批量注册（1 小时人工，零成本） | ExportersIndia / IndiaMART / TradeKey / Made-in-China 免费档 / Alibaba 免费号 | Agent 预先备好各平台载荷（取自 `supplier.json`），业主在一个窗口内连做 5 个平台的账号+手机验证 | **通过** = 5 个账号均可登录并进入「提交公司档案」入口；任一平台要求付费或营业执照原件 → 单列到业主决策项，不卡住其余四个 |
| **P3** | 提交内容一致性抽检（半天） | P2 提交的每份档案 | 逐字比对提交值 vs `supplier.json`（主体名、USCC、地址、邮箱、电话、MOQ、付款方式、510(k) 措辞、自报数字标注） | **通过** = 100% 一致；出现任何口径漂移 → 修载荷模板而不是手改档案 |
| **P4** | 买家 Agent 命中复测（1 天） | 6 个查询词 × 10 个索引 | 逐个 MCP 实调（Reevol / Requstory / BeaconMFG / OpenFirmList / MiC / ForthSource 等），记录是否返回 iShine | **通过** = 命中率 ≥ 60%；**淘汰** = 某索引连续两次 0 命中 → 记录原因并降级，不重复投入 |
| **P5** | 认领转化观测（持续） | 已提交/已发起条目 | 每月复查条目是否上线、是否可被搜到、是否展示联系方式 | **通过** = 上线后档案含主体名 + 联系方式 + 至少一个产品关键词 |

---

## 6. 建议埋点与衡量指标

### 6.1 渠道级台账（每个目录一行，随成果册更新）

| 字段 | 说明 |
|---|---|
| 渠道 / 地区 / 语言 | 如 Reevol / 全球 / en |
| MCP 端点与鉴权状态 | 免 key / 401 / 402 / 需 token |
| robots 允许状态 | 档案页路径是否被 `*` 组允许（含实测日期） |
| 免费档 / 付费档 | 及价格（付费档需业主批准才动） |
| 注册门槛 | 邮箱 / 手机 OTP / 营业执照 / 法人实名 / 付费 |
| 档案页 URL + 可读性 | URL 与 P1 结论 |
| 在库状态与查询证据 | 查过哪个接口、什么时候、结果 |
| 提交/认领状态与日期 | 已提交 / 待验证码 / 已上线 / 被拒 |

### 6.2 动作级指标（每次提交记一笔）

- 验证码/一次性链接是否被业主完成、完成耗时（分钟）；
- Agent 为这次提交消耗的 token 与工具调用次数（用于判断何时可自动化）；
- 载荷模板复用率（是否直接由 `supplier.json` 生成，无需手工改写）；
- 提交后被平台以什么理由驳回（重复 / 资质不足 / 审核不通过）→ 反哺规则。

### 6.3 买家侧指标

- 固定查询词集（建议 6 个：`Shenzhen IPL manufacturer`、`IPL hair removal OEM`、`home IPL device supplier China`、
  `IPL 私人品牌代工`、`IPL 脱毛仪 代工厂`、`IPL private label manufacturer`）在每个索引的命中与否；
- 目录页 → 询盘转化（按目录来源标注邮件主题或引荐参数）；
- 询盘→样品的转化（MOQ 阶梯在入口处被正确理解的比例）。

### 6.4 站点侧指标（每月巡检）

- `supplier.json` 字段完整率（目标 100%，守卫强制）；
- `llms.txt` 版本与变更日志完整性；
- 目录互链可达率（llms.txt / JSON-LD sameAs / supplier.json 三处链接逐个打开核对外链可达）；
- 关键事实一致率（产品页 vs llms.txt vs supplier.json 的 MOQ/保修/付款/价格口径）。

### 6.5 放权评估（对应宪法 §2.4）

达到「载荷准备与提交可自动化」的判定：抽样核对一致率 ≥ 98% 且连续 3 个月无口径事故，
且每次提交都有可回读的完整载荷与回执；在此之前，验证码、付费与合规口径仍由人工把关。

---

## 附 · 本轮新增复现脚本

| 脚本 | 作用 |
|---|---|
| `../_machine/scratch/registry-regions.mjs` | 区域/平台关键词扫注册表并逐个实测 tools/list |
| `../_machine/scratch/trade-data-probe.mjs` | 贸易/海关数据类 MCP 盘点 + Made-in-China 在库检索 |
| `../_machine/scratch/robots-probe.ps1` | 批量抓 robots.txt 并提取 `*` 组 |
| `../_machine/scratch/robots-node.mjs` | 换浏览器 UA 复抓被 WAF 挡的平台 |
| `../_machine/scratch/friction-probe.ps1` | 注册页关键词命中表（免费档/手机/执照/付费） |
| `../_machine/scratch/reevol-resend.mjs` | Reevol 验证码重发（验证重发链路可用） |
