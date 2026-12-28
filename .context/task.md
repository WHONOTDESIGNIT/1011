# 任务：iShine 色彩主题规范（业主自有）

> 本文件是本任务的唯一状态源。任何接手本任务的 agent 先读它，再读
> `.context/MEMORY.md`（全体 agent 共享记忆）。
> 最后更新：2026-12-27

## Goal

为 iplmanufacturer.com 建立**属于业主自己的**色彩主题规范：以
https://www.develodesign.co.uk/ 的配色方案为主要参考，把色值从「散落在 33 个文件里的
612 处硬编码」收口成「有角色、有对比度下限、有构建守卫」的三层令牌体系，
并把本轮实现中做过的审美判断连同**被否决的备选方案**一并交付给业主。

## Expected behavior

- 全站 `astro/src/` 内不再出现色板以外的硬编码 hex；出现即构建失败。
- 组件只引用语义令牌（`--ishine-*`）；改色值只改 `src/styles/tokens.css` 一处。
- 所有文字/背景配对满足 WCAG AA 下限（正文 ≥ 4.5:1，大字 ≥ 3:1）。
- 参考色板（`docs/design-references/develodesign/`）明确标注为「参考，不是规范」。
- 与 23 个语种无关：纯 CSS 改动，**不新增任何 i18n 键**。

## Scope

| 范围 | 文件 |
|---|---|
| 令牌体系 | `astro/src/styles/tokens.css`（三层）、`astro/tailwind.config.mjs`（ishine 命名空间） |
| 组件与页面 | `astro/src/**`（33 个文件，612 处硬编码） |
| 守卫 | `astro/scripts/check-theme-tokens.mjs`（新增）＋ `astro/package.json` 构建链接入 |
| 规范正文 | `docs/COLOR-THEME-SPEC.md`（新增） |
| 治理 | `.context/task.md`（本文件）、`.context/MEMORY.md`（共享记忆）、`AGENTS.md` |
| 标注 | `docs/design-references/develodesign/color-palette.md` 加「参考非规范」抬头 |

## Constraints

- 提交内不得出现绝对盘符（`ops/seo/clean_check.py` R1–R6 须 0 命中，在工作树内跑 `--staged`）。
- **一个 checkout 一个写入者**：本轮全部写入在仓库外的独立 worktree
  （分支 `feat/color-theme-spec-2026`，基线 `origin/main`）。主 checkout 上他人未提交的
  改动全程未碰、未 stash、未 commit。
- 构建必须绿：`cd astro; npm run build` → `✅ all checks passed`。
- **不得为了通过守卫而放宽守卫**；守卫失败先读 `ops/RUNBOOK.md`。
- 语言包（`astro/messages/*.json`）本轮不改：这是纯 CSS 任务。
- SVG 表现属性（`fill=""` / `stroke=""`）保留字面量：浏览器不支持在表现属性里写 `var()`。

## Acceptance criteria

1. `node astro/scripts/check-theme-tokens.mjs` 通过（0 处越界色值）。
2. `npm run build` 全绿，页数与基线一致。
3. 对比度复核：原先 4 处不达 AA 的配对全部达标
   （`#6b7280` 压淡紫底 4.27:1、`#8a8a93` 压淡紫底 3.27:1、白字压 `#aeaeae` 2.22:1、
   `#9ca3af` 压浅底 2.43:1）。
4. `docs/COLOR-THEME-SPEC.md` 存在，写明色板、语义角色、对比度下限、禁用组合、迁移映射与未完成项。
5. `AGENTS.md` 含工作提示词；`.context/MEMORY.md` 存在且其它 agent 可读可续写。
6. 提交前 `python ops/seo/clean_check.py --staged` 合计命中 0。

## Explicit assumptions

- **A1｜本轮不重新调色。** 参考色板已被全站采用；改 hue 是一次未经业主确认的视觉变更。
  本轮做的是「把借来的色板收口成自己的体系」。重新调色作为备选记录在决策表 D1。
- **A2｜令牌原语名不重命名。** `--color-*` 已被 33 个文件、tailwind 配置与 6 个独立页接线，
  重命名为 `--ishine-*` 的收益低于回归风险；业主自有命名落在语义层。决策 D2。
- **A3｜参考色板是「参考」，不是「规范」。** 规范以本站的令牌体系为准，
  参考色板只作为出处记录。见 D3。

## Decisions

| # | 决策 | 理由 | 被否决的备选 |
|---|---|---|---|
| D1 | 不重新调色，只把色板收口成自有体系 | 参考色板与线上已用色值 1:1 相同（`#563cfa` 等）；换 hue = 未确认的视觉变更 | 重新推导品牌 hue（业主确认后另开一轮） |
| D2 | 三层架构：原语 `--color-*` / 语义 `--ishine-*` / 旧别名 | 原语名重命名要动 33 文件 + tailwind + 6 独立页，回归风险大于收益 | 全部重命名为 `--ishine-*` |
| D3 | 参考色板文档加「参考非规范」抬头 | 避免后来者把 Develo 的变量名当成本站规范 | 直接删掉参考文档（丢出处） |
| D4 | 语义层用 `--ishine-*` 命名空间 | 站名归属明确，与 `--color-*` 不冲突，且不与任何旧变量重名 | `--sem-*`（太泛）、`--dsh-*`（缩写难读） |
| D5 | 删掉 `--develo-*` 别名与 tailwind 的 `develo` 命名空间 | 自有站点不该在令牌命名空间里挂竞品品牌名；全站无 `develo-*` 类引用（实测 0 命中） | 保留（无害，但语义上错位） |
| D6 | 把 5 个在用但不在色板的色值「提升」为正式原语 | 它们各带独立含义（品牌 hover / 深强调 / 最深紫 / 统计卡暖色两枚），归并会丢信息 | 全部吸附到既有档位（会让深紫变浅、统计卡四色塌成两色） |
| D7 | 天蓝系（`#0369a1`/`#0ea5e9`/`#0284c7`/`#1155cc`）并入品牌色 | 全站存在两套并存链接色；链接色应当只有一个 | 保留天蓝作为「信息色」（会继续两套链接色并存） |
| D8 | 单黑：纯黑 `#000000` 收敛到墨色 `#020303` | 站点已把 `--color-ink` 当墨色用；两套黑没有语义差别 | 保留两套黑（无收益，只是习惯） |
| D9 | 对比度下限写成规范条款并同时修 4 处不达标配对 | 规范如果不带下限就只是一张色表 | 只写色表（对比度问题继续潜伏） |
| D10 | 统计卡四色保留（暖褐 / 墨 / 琥珀红 / 深紫） | 四张卡靠颜色互不相同来区分统计口径 | 统一成品牌阶（卡片彼此无法区分） |
| D11 | 提示框保留琥珀系，声明为 `--color-warn-*` | 提示必须能被一眼认出是提示，不能长成正文色 | 提示框也用品牌紫（提示与正文不可区分） |
| D12 | 环境渐变的 4 个色斑（蓝/蓝/紫/粉）收进品牌族 | 它们来自 Develo 的装饰层，与本站品牌色毫无关系；低透明度下色相差异几乎不可见 | 保留原色斑（页面背景偏冷，与品牌紫脱节） |
| D13 | 新增构建守卫 `check-theme-tokens.mjs` | 「色值只能来自令牌」不写成守卫就只是一句倡议 | 只在文档里写规则（下次就破功） |
| D14 | 守卫只拦 hex，rgba() 暂不拦 | rgba 出现 226 处且多为阴影/渐变；v1 先把最硬的 hex 收口，rgba 列入未完成项 | 一次把 rgba 也收口（本轮范围会失控） |
| D15 | 6 个绕过 BaseLayout 的独立页，body 底色统一为 `--ishine-surface-page`、文字色统一为正文令牌 | 这 7 个页面此前是白底纯黑字，其余 4,600+ 页是灰底 `#333333` 字，同一站点两套观感 | 保持各页各样（本轮主题统一就无从谈起） |
| D17 | 对比度条款按「是否承担功能识别」分档，不按「是不是线」分档 | 自查发现初版「UI 描边 ≥ 3:1」会把纯装饰分隔线也套进去，逼着设计加深所有分隔线；实测 `gray-200` 压白 1.24:1 是装饰线的正常值 | 只按视觉重要性一刀切 3:1 |
| D18 | 给 `marketplace` 页补内联令牌块，并把它加进 `check-page-tokens.mjs` 的名单 | 它绕过 BaseLayout 且**从未内联令牌**：33 处 `var(--color-*)`/`var(--ishine-*)` 全是死引用，浏览器退回 initial 值；页脚因此是「浅灰字压白底」2.08:1。这与 2026-12-14 那次静默退化同款，但守卫名单漏了它 | 只改页脚颜色绕过（治标：页面其余 33 处死引用仍在） |
| D16 | 品牌色阶编号按亮度严格递减重排（50→900） | 原 `blue-200/blue-400` 与 `primary` 编号不构成单调色阶，像色阶却不是色阶 | 沿用 Develo 的原编号（无法按编号推断深浅） |

## State

### Done & verified

- [x] 侦察：develo 色板抓取（`styles-GR4OB7JB.css` → `:root` 全量变量 + 编译后 hex 频次）。
- [x] 盘点：src 内唯一色值 **72 → 2**；硬编码出现 **612 → 250**；越界色值 **47 → 0**。
      剩余 250 处全部是 SVG 表现属性字面量（浏览器不支持在表现属性里写 `var()`）。
- [x] 令牌体系落地：`tokens.css` 重写为三层（原语 / 语义 / 旧别名），36 个原语色。
- [x] 语义层落地：40+ 个 `--ishine-*` 令牌；tailwind 新增 `ishine` 命名空间，删 `develo` 命名空间。
- [x] 守卫落地并接入构建链首位：`check-theme-tokens.mjs` 通过。
- [x] 4 处对比度不达标配对已修（见验收 3）。
- [x] 文档：`docs/COLOR-THEME-SPEC.md`、`.context/task.md`、`.context/MEMORY.md`、`AGENTS.md`。
- [x] 完整构建绿：`npm run build` → ✅ all checks passed，4,693 页（基线 4,693 一致），
      标题超标 0/0、描述超标 1/1、astroAssetSize 811.5 KB（+0.3%）、maxCssChunk 57.4 KB（+0.3%）。
- [x] clean_check 命中 0（44 个暂存文件，工作树内 `--staged`）。
- [x] axe 复扫（11 个页面，含 6 个独立页）：**0 处 color-contrast 违规**。
      报出的违规全是既有结构问题（`region` 地标、`heading-order`、`landmark-one-main`），与色彩无关。
- [x] meganav 基线按守卫指示重记（7 份复制关系导航同步改了同一处占位图底色，结构指纹未变）。
- [x] 顺带修掉一个既有缺陷：`marketplace` 页补内联令牌块（此前 33 处色彩引用全是死引用），
      并把它加进 `check-page-tokens.mjs` 名单防复发。
- [x] 提交 / 推送 / PR：3 个提交 —— `f7b25027`（主体，44 文件 +1255/−445）、
      `230bb06e`（State 收尾）、`22adb7ba`（marketplace 令牌修复）
      → 推送 `feat/color-theme-spec-2026` → PR #184 https://github.com/WHONOTDESIGNIT/1011/pull/184
      → PR head = `22adb7ba`（业主合并）。
- [x] 结构未被触碰的证明：`git diff HEAD~1 HEAD -- astro/src` 里含标签的增行 80 条 / 减行 80 条，
      一一对应且只差颜色值 —— 因此 axe 报出的 `region` / `heading-order` / `landmark-one-main`
      必然是既有结构问题，与本次色彩改动无关。

### Remaining

- 业主合并 PR #184 → main
- PR 合并后的线上复核（Netlify 部署 → 抽查若干页面的计算样式是否命中令牌）

### Blockers

（none）

## Dead ends

| 尝试 | 为什么失败 |
|---|---|
| 用 `#hex` 通用正则盘点色值 | 把 CSS id 选择器 `#back-to-top` 误判成 `#bac` 色值，虚增 4 处；改用 `(?![0-9a-zA-Z_-])` 负向前瞻后归零 |
| 用「最近邻亮度」自动吸附越界色值 | 纯亮度距离会把 `#e7e5ef` 吸到琥珀边框 `#fde68a`（色相完全错位）；改为人工按角色指定映射 |
| 在 SVG 表现属性里写 `var()` | 浏览器不支持（表现属性不是 CSS 声明）；只能保留字面量，守卫对这一类技术性放行 |
| 把「UI 描边 ≥ 3:1」写成无条件条款 | 自查时发现本站默认描边 `gray-200` 压白只有 1.24:1；条款过宽会把纯装饰分隔线也逼成视觉噪音。已改为按「是否承担功能识别」分档 |
| 只信生产站的 axe 结果就收工 | 生产站 `/marketplace` 确实报了 1 处 `color-contrast`（`.footer-contact-text`），但本地构建同页是 0 —— 两次审计跑的不是同一份代码。追下去才发现根因：该页从未内联令牌块，`var(--color-*)` 全是死引用 |
| 改完 6 个独立页的 body 底色/文字色后只靠肉眼判断对比度 | 改为起本地 preview 用 axe 跑 11 个页面实测：0 处 color-contrast 违规才算数 |
| 用「值最长的令牌」猜语义 | 长度与角色无关；改用「同一 hex 在站内是否始终同角色」来定映射表 |
| 给 `--primary-color-hover` 补定义之前就以为 hover 有令牌 | 该变量从未定义，CookieConsent 一直靠字面量 `#4a2fe0` 撑着；本轮补上定义 |
