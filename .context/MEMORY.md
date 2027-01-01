# 共享记忆（全体 agent）

> 这份文件是**所有**在本仓库干活的 agent 的共享记忆，不是某个任务的私有笔记。
> 规则：**读之前先读**（别覆盖别人的段落），**做完一件事就追加一条**（只追加，不要重写别人的段落）。
> 任务状态在 `.context/task.md`，那份是「当前任务」，这份是「长期教训」。

---

## 色彩主题（2026-12-27 建立）

全站色彩只有一处事实源：`astro/src/styles/tokens.css`。三层结构：

1. **原语层** `--color-*` —— 唯一允许出现 hex 的地方。
2. **语义层** `--ishine-*` —— **组件只引用这一层**。回答「这个颜色拿来干什么」的那一层。
3. **旧别名** `--text-color` / `--border-color` / `--blog-*` / `--divider-color` ——
   历史上散落各处的语义名，现已指向语义层；保留旧名是为了不破坏既有引用。

改动方式：
- 想换某个颜色 → 只改 `tokens.css` 的原语层，页面代码一行都不用动。
- 想新增一个颜色 → 先加进原语层，再到 `docs/COLOR-THEME-SPEC.md` 写清它的角色与对比度。
- 组件里写 `#xxxxxx` → **构建直接失败**（守卫 `check-theme-tokens.mjs`）。

规范全文：`docs/COLOR-THEME-SPEC.md`。

### 几条硬规则（踩过才知道）

- **SVG 表现属性（`fill=""` / `stroke=""`）里的字面量不能改成 `var()`** —— 浏览器不支持。
  守卫对这一类技术性放行，但字面量必须与对应令牌**逐位相同**（本轮就抓到过 `#6b7280` 与
  令牌 `#6b7380` 差一个十六进制位的同色漂移）。
- **同色不同写法是漂移**：`#6b7280`（Tailwind 灰 500）与 `#6b7380`（本站灰 500）肉眼无差，
  却是两个值。盘点色值必须先归一化（3 位补齐为 6 位、小写），否则统计会虚增。
- **盘点 hex 时要给负向前瞻** `(?![0-9a-zA-Z_-])`，否则 CSS id 选择器 `#back-to-top`
  会被当成 `#bac` 色值。
- **两个半黑**：`#000000` 与 `#020303` 之前并存。本轮统一到墨色 `#020303`。
- **两个几乎同色的紫**：`#563cfa` / `#4a2fe0` / `#3a28c9`。后两个不是重复色，
  分别是 hover 与深强调，已提升为品牌阶 600 / 700。
- **两个并存链接色**：`#0369a1`（天蓝）与 `#563cfa`（品牌紫）。已并入品牌色。

### 对比度下限（写进规范了，不是建议）

- 正文 / 小字（< 24px，或 < 18.66px 粗体）：**≥ 4.5:1**
- 大字（≥ 24px，或 ≥ 18.66px 粗体）：**≥ 3:1**
- 承担功能识别作用的描边 / 图形：**≥ 3:1**；纯装饰分隔线、卡片边框不设下限，
  但不得作唯一可交互识别（修正此处早期「一律 3:1」简写，与规范 D17 对齐）
- 焦点环：**≥ 3:1**，且与相邻两种表面都要成立

已知不达标就别用：
`gray-500` 压 `gray-100`（4.35）、`gray-400` 压浅底（2.43–2.67）、
`gray-500` 压品牌淡紫底（4.27）—— 都低于 AA，浅底上的小字用 `gray-600` 或更深。

---

## 本仓库的通用教训（跨任务复用）

- **构建守卫跑在 dist 上，代码守卫跑在 src 上**：新加一个「源级」守卫时，放在构建链**最前面**，
  1 秒内失败，别让开发者等 10 分钟构建。
- **`var(--x, #fallback)` 里的 fallback 必须等于令牌的实际值**。本轮就有 5 处 fallback 与
  令牌定义对不上（`--lighter-text-color` 令牌是 `#666666`，代码里写 `#7B7B7B`）。
  令牌一改，这些 fallback 就成了静默的过期值。
- **令牌缺失不会报错，只会静默退化**：浏览器对未定义的 `var()` 是整条丢弃声明
  （不是回退到 fallback，除非写了 `var(--x, fallback)`）。2026-12-14 就出过
  「构建全绿但统计数字压在深色卡片上、对比度 1.01:1」的退化。
- **7 个页面绕过 BaseLayout**：首页、`marketplace`、`meet-the-team`、4 个 `services/*`。
  它们不加载 `global.css`，令牌必须自己内联。**新增独立页时，
  `check-page-tokens.mjs` 的名单与内联必须同步做** —— 名单漏一页，那一页的
  `var(--color-*)` 就全是死引用。
- **死引用不报错，只退回 initial 值**：`marketplace` 曾有 33 处 `var(--color-*)` 引用
  而页面从未内联令牌块，浏览器把整条声明丢掉 → 页脚 `#b4b4b4` 浅灰字压白底，
  对比度 2.08:1（几乎看不见），构建全绿、axe 在生产站能查到、但守卫查不到。
  这是 2026-12-14 那次退化的同款，只是当年名单里没有这一页。
- **`.context/task.md` 是任务状态，`.context/MEMORY.md` 是长期教训**。前者会被下一个任务
  整体替换，后者只追加。

---

## 工具链备忘（本轮实测有效）

- 盘点色值 / 做逐文件替换：写 `.mjs` 脚本到仓库外的 scratch 目录再 `node` 跑。
  **不要**用 `node -e` 内联脚本（PowerShell 传参会毁掉引号）；scratch 目录里解析不到工作树的
  `node_modules`，脚本只用 node 内置模块就没事。
- `node_modules` 在 worktree 之间用 **junction** 复用（`New-Item -ItemType Junction`），
  省掉每次 ~10 分钟的 `npm install`。构建产物落在各自的 `dist`，互不干扰。
- PowerShell 5.1：脚本文件若要给 PS 执行必须纯 ASCII；`&&` / `||` 不可用；
  `Select-String -Path` 把 `[slug]` 当通配符 → 用 `-LiteralPath`。
- 工具参数里的 Windows 反斜杠路径会被转义层吃掉 → **一律用正斜杠**。
- 仓库内的写入一律用**正斜杠相对路径**；提交前 `clean_check.py --staged` 命中必须为 0
  （R1 禁绝对盘符）。
- 行尾：仓库文件是 CRLF，`core.autocrlf=true`。用脚本改文件时按 CRLF 写回，别引入全文件 diff。
---

## 色彩主题 v2（2026-12-27 晚间追加，接 PR #184 合并后）

1. **只扫源 hex 等于没管颜色**：v1 源级 hex 已清零，但 Tailwind 默认色板类（bg-sky-600、text-violet-700 等）
   不含 hex，编译后往产物 CSS 里注入了 **33 个色板外 hex**；源里还留着 226 处数字 rgba()（75 个唯一值），
   阴影黑底混了 4 种（#000 / #020303 / #0f172a / #101828）。v2 三层防线才堵住：源级 8 条规则 +
   astro build 后立即扫外部 CSS hex + 独立页自动发现。
2. **Tailwind 3.3 的 var() 颜色不能配斜杠透明度**：config 里写 bg: "var(--x)"，组件写 bg-var/80 会被
   Tailwind **静默整类不生成**（实测基线已有 bg-neutral-50/60 等 4 处因此失效）。原语色阶用
   rgb(var(--rgb-*) / <alpha-value>) 才能支持斜杠类与同色透明渐变终点；语义 ishine 类直接用 var()，
   并用守卫禁止 ishine-* 斜杠类（别为每个语义再维护一套易漏改的 RGB 别名）。
3. **global.css 的 !important 颜色覆盖是认知毒药**：v1 前把 text-sky-700 刷成品牌紫，bg-sky-600 却还是天蓝，
   造成「代码写蓝渲染成紫、链接紫按钮蓝」的半迁移态。v2 已删掉全部颜色 !important 覆盖，并给
   Tailwind config 做白名单 theme.colors（默认 sky/violet/purple/emerald 等色族从配置层彻底消失）。
4. **手写名单必漏，源码标签自动发现才不漏**：check-page-tokens.mjs 现在从 src/pages 找不含 <BaseLayout
   标签的路由页（注释里提 BaseLayout 不算），按 flatten-html 规则映射到 dist/*.html 查内联令牌块。
   注意 MIN_EXPECTED=7 下限：若真把独立页迁回 BaseLayout 导致页数变少，要显式改下限而不是让它静默变松。
5. **守卫自测不碰真文件**：npm run selftest:theme-guards 在 os.tmpdir() 造样本测 20 个正反用例。
   守卫脚本本身支持传可选目录参数（node scripts/check-built-colors.mjs <dir>），这就是自测能秒跑的原因。
6. **CSS 字面量 hex 不允许「在色板内就直接写」**：v2 源级守卫规定组件里非 SVG 处 hex 一律 0（色板内的也不许），
   SVG 表现属性（fill/stroke 等）里的 hex 则必须是色板内值 —— v1 对 SVG 属性是完全跳过不查的，这是漏洞。
7. **同一语义色可以有两个角色名**：如 --color-accent-ember 同时被 --ishine-accent-ember（统计卡）与
   --ishine-text-danger（表单错误文字，白底 5.51:1）引用；同理只加 1 个成功绿 --color-success (#047857)
   配白字 5.48:1，专门给认证通过徽标，装饰圆点和 CTA 一律回品牌紫。B 端深色 hero 的环境光斑用
   --ishine-glow-*（brand-500/700 较高 alpha），浅底薄纱用 --ishine-veil-*（8–9% alpha），两者不能混用
   （9% 深紫光斑压在深底上几乎看不见）。
8. **对比度不能只看白底**：gray-500 (#6b7380) 压白 4.78、压页面底 gray-50 是 4.58（达标），但压 gray-100
   是 4.35、压 brand-50 淡紫底是 4.26（不达标）；brand-300 浅紫作 --ishine-text-on-dark-accent 只能放深底
   （压墨底 12.01、压 ink-900 10.38），放品牌主色 brand-500 实底上只有 3.57:1。
9. **脚本一律写 .mjs 文件再 node 跑**（仓库外 scratch 目录）：bash heredoc 与 node -e 双引号都会吃掉一层
   反斜杠，正则 d / s 写进脚本文件也变 d / s（JS 字符串未知转义吞反斜杠），曾导致枚举脚本返回 0 命中。
10. **批量替换先干跑全量对账再落盘**：映射表必须「未映射 = 0、转换后残留 = 0、预期计数精确相等」全过才写文件；
    替换多行块时判断原文件换行要用内容（t.includes("
")）而不是文件路径字符串，否则 CRLF 里夹 LF。
11. **git 提交作者变成 `--show-origin` 的原因**：共享 `.git/config` 里的 `user.name`/`user.email` 曾被错误命令写成
    字面字符串 `--show-origin`（v1 两个本地提交 f3eac050/22adb7ba 作者因此是 `--show-origin`）。
    2026-12-27 v2 已 `git config --unset user.name` 与 `--unset user.email` 移除这两个坏的仓库级覆盖，
    回退到用户全局 `.gitconfig`（WHONOTDESIGNIT）。若以后又遇到，先 `git config --list --show-origin | grep user.` 定位。

---

## B2B 目录收录（2026-12-29 建立）

1. **目录收录的价值判据是「档案页路径是否被 robots.txt 允许」，不是平台权重。** 实测：europages.co.uk 与 wlw.de 对
   `User-agent: *` 是 `Disallow: /`（全站封杀），kompass.com 封 `Disallow: /c/`（档案页路径即 `/c/<slug>/`）——
   这三家权重最高，但挂牌对 AI Agent 零价值。而 made-in-china / exportersindia / dir.indiamart / supplier.alibaba
   的档案页允许被读。**先查 robots 再决定投哪个平台**。
2. **平台侧 MCP 基本都要钱**：mambabuilt(europages) 401、importyeti-scraper 401（$2/1k）、alibaba-supplier-intel 402、
   全部 Apify 系 1688/MiC scraper 401。真正免 key 的只有自建索引与 pipeworx 的 Made-in-China 网关。
   → 收录的理由应写成「档案页能被任意 agent 读到」，而不是「能被某个 MCP 查到」。
3. **Requstory 的域名校验并不强制**：弹窗写「work email at iplmanufacturer.com」，但填 ishineco.com 域邮箱被接受并收到
   一次性登录链接。**平台规则必须逐个实测，不能互相推断** —— 同一个「认领」在 Requstory 与 OpenFirmList 是两套规则。
4. **ishineco.com 邮箱是活的**（MX = mxbiz1/mxbiz2.qq.com，SPF include:spf.mail.qq.com）；打不开的是网站（无 A 记录）。
   `iplmanufacturer.com` 才是**没有 MX** 的那个。前五轮把这两个搞反了，导致差点让业主把唯一的收件域名换掉。
5. **D-U-N-S / USCC 这类主体标识符应该直接进 Organization JSON-LD 的 `identifier` 数组**（PropertyValue + propertyID），
   并在 llms.txt 与 supplier.json 里各写一份，用构建守卫 `check-supplier-json.mjs` 四方比对（档案 / 语言包 / llms.txt / JSON-LD）。
   同理，JSON-LD 的 `name` 若与全站口径是第三个写法，AI Agent 的实体归一会直接失败 —— 别名要进 `alternateName`。
6. **多平台注册的通用门槛是手机 OTP**：exportersindia / indiamart / tradekey / alibaba 实测均命中手机要求，
   而免费档往往是「能建号但档案页被降权」（exportersindia 的 `/view_free_member_mobile.php` 就被 robots 单独屏蔽）。
   → 正确做法是让业主在一个窗口内批量做完，Agent 预先备好载荷；不要逐个平台零散地打断业主。
7. **PowerShell 5.1 读无 BOM 的 UTF-8 文件会按 ANSI 解码**：`Get-Content -Raw` 把 UTF-8 中文读成乱码，
   写回后文件就毁了（本轮在成果册上踩过一次）。读文件用 `[System.IO.File]::ReadAllText` / node 的 `readFileSync(..., 'utf8')`。
   同理，`.ps1` 脚本文件本身若无 BOM，PS 5.1 也按 ANSI 解释脚本里的中文字面量 → 脚本里的中文匹配会静默失效。

---

## AI 契约与发现层工程教训（2026-12-28）

1. **线上 MCP 与 main 都可能在任务中途被另一路 agent 推进**：本任务开始时 MCP 是 8 工具只读，实测已升级为 10 工具有状态预审（Blobs 存线索 + SMTP 审批 + claim_token）。做任何 llms-full / agents.json 前必须现场 tools/list + 读最新 leads/service.ts 与 mcpGuard.ts，不要信上一轮摘要里的工具数和「无状态」假设。
2. **mcpGuard 实际约束比 zod schema 更严**：字符串参数单值 >200 字符会被守卫拦截（即使 inputSchema 写 max 500）；匿名突发 8 次/5s 会返回非 JSON 的 429。同步脚本必须串行 sleep ≥800ms、处理 Retry-After、先检查 res.ok。
3. **AJV 编译带 $defs 的官方 schema 不能漏 $ref**：只传整个 schema 对象而不引用 #/$defs/ServerCard 时顶层没有约束，所有样本都会「通过」。注册后用 getSchema(baseId + "#/$defs/X") 或写 { $ref: ... } 包装，并永远跑一个必失败的负向样本自证守卫有效。
4. **页脚认证文案可能在语言包里有两处同值键**：teamPage.footer.certInfo 与 develoCore.clone.footer.certLine1 共用同一字符串。改页脚旧认证口径时按字符串值全局定位所有键；替换后跑 check-cert-claim-parity.mjs 与 check-fda-wording.mjs。
5. **check-llms-specs.mjs 在基线里残留过时型号标签**：遇到「找不到 [label]( 行」先看标签本身是否已退役/过时，按 RUNBOOK 只校准标签映射，不删规格比对断言。
6. **与 supplier.json 守卫共存**：llms.txt 必须含小写短语 indicative unit-price range、全部 10 种付款方式、3 个主体标识符、中文法定名及 directoryProfiles 全部 URL；同时禁裸 URL，所以付款方式放进 supplier.json 链接后的 note 文本、目录外链单列分节即可双过。
---

## 认证声明（2026-12-31 建立）

站点页面、机器可读档案和契约三者对「我们持有什么认证」必须说同一句话。

- **认证现状的唯一事实源是契约与已上线的机器可读档案**，不是页面文案。
  页面与契约矛盾时，改页面。
- **改认证声明必须 23 语种同轮改**。只改 `en.json` 会让其余 22 个语种继续对外声称持有，
  而且这类漂移不会被任何现有守卫抓到（守卫以英文源为基准，英文源改了它跟着走）。
- **不要用 `JSON.stringify(obj, null, 2)` 重写语言包**：各语言包的历史格式并不统一
  （缩进、行尾、个别内联对象都不同），整体重排会造出几千行噪声 diff，且会把 CRLF 变成 LF。
  要按 JSON 路径做行级替换，保 CRLF 与原缩进。
- **判定一个声明是否致命，要同时证明三件事**：JSON 路径存在、模板真实引用它、
  它的意思与契约相反。只存在于 JSON 里的死键是清理项，不是致命冲突。
- **新增的 fail-closed 守卫**：`astro/scripts/check-cert-status-parity.mjs`
  （状态句 × 23 语种 × 模板徽章 × `supplier.json` × `llms.txt`）。
  标记短语登记在 `astro/scripts/cert-status-markers.json`，取自各语种自己的
  `teamPage.footer.certInfo`，所以它既能守住口径，又不会写死任何一句英文。

## 博客译文的声明漂移（2026-12-31 建立）

- **英文源改了，不等于语种改了。** 一次「对齐事实」的提交如果只改英文源，22 个语种就会继续对外发布
  旧声明，而且不会触发任何构建报错 —— 现有守卫全部以英文源为基准，英文源改了它们跟着走。
  凡是「一次改、22 处要跟」的内容，必须同轮把语种改完。
- **语种多、文件多的内容，要有一条「语种不得比英文源多出声明」的守卫**，否则清理永远只做一半。
  `astro/scripts/check-blog-cert-claims.mjs` 就是这条：按标准号计数，语种不得多于英文源。
- **计数要按标准号而不是整串标准名**：各语种写法不一（`ISO 13485` / `ISO-13485` / `أيزو 13485`），
  只认 `13485` 与 `MDSAP`（含全角）这两个稳定形式，否则守卫会漏掉转写写法的语种。
- **逐语种词表必须用语料实证校准**：先在「有残留」的状态上确认守卫抓得到，
  再在「已修好」的状态上确认全语料 0 误报。问句与否定句（免责句「这是买家会搜的短语，不是我们的声明」）
  必须排除，否则会把正确的免责句判成虚假声明。
- **段落/句子对齐不可靠**：各语种会合并或拆分句子，按句序对齐的检测会大量误报；
  与其做对齐，不如直接比「语种里的标准名次数 vs 英文源里的次数」。
- **「同一句文本在多个路径重复」会让按文本替换改错地方**：语言包里 `derisk.steps[2].body`、
  `faq.items[0].a`、`badges[0].body` 这类路径的值可能一字不差地出现在别处，
  而且两处需要的新文案还不一样。批量改语言包必须**按 JSON 路径定位替换**（自己写位置感知的扫描器），
  不能用「找文本 → 替换全部」。
- **语言包里的「数组」常常是数字键对象**：`{"0": {...}, "1": {...}}` 而不是 `[{...}]`；
  按数组下标写路径时两种都得认。
- **验证补丁管线要拿副本干跑**：在真仓库上批量落补丁前，先用一份拷贝跑一遍替换器，
  看实际产出对不对 —— 这次干跑就抓出了「值不唯一」和「数字键对象」两个真 bug。
- **替换器必须幂等**：若新文案以旧文案为前缀（`old` ⊂ `new`），第二遍替换会把后缀套两遍。
  判据用「新文案出现且旧文案已不存在」而不是「旧文案出现一次」。

## 契约口径与站点口径（B / C 级裁定，2026-12-31 建立）

- **翻译会把「娇嫩」悄悄升格成「敏感」。** 契约对 Eirene 的 UV 过滤写的是
  “extra protection for **delicate skin** during treatment”，但 9 个语种把它译成了字面的「敏感肌」
  （de 的 empfindlicher Haut、id 的 kulit sensitif、ko 的 민감한 피부 等）。
  → 凡是「不得提」的定位，光看英文源不够，**每个语种都要单独扫**；
  守卫词表要用词干（stem）而不是整句，才能挡住变格后的写法。
- **同一句话在别的产品块里出现是正常的**：Emerald 真的定位敏感肌、
  FAQ 里也确实有「IPL safety for sensitive skin」这类安全提示。
  → 改文案必须**按 JSON 路径定位**，不能按文本全局替换，否则会把 Emerald 的定位一起改掉。
- **守卫不接进 build 链等于没有。** `check-brand-facts-consistency.mjs` 写了 8 条规则却一直没进构建链，
  所以「同一事实多种写法」才会漂移。2026-12-31 把它接进 build 链（error 才失败，warn 不失败），
  并加了 3 条新规则。
- **契约快照只能放稳定字段。** 线上 MCP 的 `current_status` / `current_date_china_utc8` /
  `current_status_explanation` 是「今天的状态」，写进仓库就等于发布一个会过期的状态。
  仓库副本只取日期与规则，状态类字段留在线上。
- **改契约会公开到 llms.txt**：`generate-llms-full.mjs` 把 `contract.orderTerms` 整块写进 llms-full.txt，
  所以契约一改，披露面就变了 —— 证据台账要同步补行。

## FAQ 条目写了不等于显示（2026-12-31 新发现）

- **`/faq` 页是逐条显式列举的。** `astro/src/pages/faq/index.astro` 把每条 FAQ 的
  question / answer / links 一条条写出来，语言包里新增一个 key **不会**自动出现在页面上，
  也不会进这个页面的 FAQ JSON-LD。
- **「写进语言包」不等于「披露给买家」。** PR #198 把 `paymentHandlingFees`（付款手续费）
  与 `sampleOrderValueCredit`（样品抵扣）写进了 23 个语种语言包，但**两条都没接到页面上** ——
  构建产物 `dist/faq.html` 里搜不到它们。合同口径因此没有出现在买家眼前。
  → 查「发布没有」要查**构建产物**，不能只查语言包。
- **接线完整性可以机器验。** `astro/scripts/check-faq-wiring.mjs`：
  正查（语言包每条 FAQ 键都要被页面引用，逐语种）+ 反查（页面引用的键必须存在于英文语言包）。
  改前的状态它精确报出 2 处（每条 × 23 语种），改后 0。
- **新守卫要先证明自己会拦。** 拿改前的状态跑一次反向测试，期望 exit 1；
  只跑一遍「改后是绿的」等于没验证。
- **派工前要核对语种清单。** 本轮两个工单各 11 个语种，加起来 22 个 ——
  `it` 漏派了，插完才发现少一个。**「两个 11 语种」不等于「23 语种全覆盖」。**

## 派生档案与目录登记：口径必须能追到出处（2026-12-31）

- **登记载荷会放大口径错误。** 目录登记表单里的每一个数字都是一次公开声明：
  上一轮给 OpenFirmList 的备注写的是「MOQ 500, pilot from 100」，
  电话写的是一个占位号码 —— 两者都不在站点公示事实里。
  → **登记载荷只能从 `astro/public/supplier.json` 与 `llms.txt` 取，不能手写。**
- **派生文件不得引入站点没有的门槛。** `supplier.json` 的
  `orderLadder.pilotProductionFrom` 曾写 "100 units"（站点英文包里出现 0 次），
  与同文件 `trialOrders.policy` 自相矛盾。
  → 守卫新增「每档数值都要在站点原文里有出处」+「试单三档不得被抹掉」。
- **线上 MCP 的快照不能手改。** 契约快照由 `sync-agent-contract.mjs` 从线上抓；
  线上还有三个型号的 `bulk_moq` 带着旧口径括号（见台账 C-026），
  只能由业主在 MCP 侧修完再重新同步，仓库里不能先改 —— 先改就会被下次同步覆盖，
  而且会让快照与线上不符。
- **登记平台的表单会静默改数据。** TradeWheel 注册页把提交的密码**截断到 15 位**：
  提交的 17 位密码只存了前 15 位，用原密码登录必然失败，
  实际可用的是欢迎邮件里那版。
  → 登记平台的回执、欢迎邮件与实际登录行为要**三处对账**，别只看回执。

## 目录档案要进机器可读档案（2026-12-31）

- **我们上市在哪，三处必须一起改。** `supplier.json` 的 `directoryProfiles`、
  `SeoHead.astro` 的 Organization `sameAs`、`llms.txt` 是同一份清单的三处投影；
  守卫 `check-supplier-json.mjs` 规则 8 会逐条检查 URL 同时出现在 llms.txt 与 sameAs 里
  （llms.txt 由 `generate-llms.mjs` 在构建最前面重新生成）。
  → **加一个目录档案要改三个文件，只改一个构建就红。**
- **公司档案与产品要分开说。** TradeWheel 的公司档案页已上线（可挂 sameAs），
  但同一账号下的产品要等平台审核（提交时是 Under Approval）——
  **审核没过就不能对外说「已上线」**，台账里也只声明能验证的那一项。
- **定时跑的任务没有记忆。** 工作日建档任务的每次运行都是独立对话，
  提示词里必须自带「载荷唯一出处 + 硬性底线 + 业主待办清单」，不能靠上一轮的上下文。
