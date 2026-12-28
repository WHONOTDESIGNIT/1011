# 任务：iShine 色彩主题规范 v2 —— 收口 Tailwind 色板旁路、透明色与语义层（业主自有）

> 本文件是本任务的唯一状态源。任何接手本任务的 agent 先读它，再读
> `.context/MEMORY.md`（全体 agent 共享记忆）与 `AGENTS.md`。
> v1（PR #184）已由业主合并进 `main`；本轮在同一 worktree 目录内继续推进 v2。
> 最后更新：2026-12-28

## Goal

在 v1 三层令牌（`astro/src/styles/tokens.css` 原语 `--color-*` → 语义 `--ishine-*` → 旧别名）之上，
把 v1 没管到的三类颜色旁路真正收口，使**交付到浏览器的 CSS**（而不只是源文件里的 hex 计数）
符合业主自有色彩规范：

1. **Tailwind 默认色板旁路**：源文件 hex 已为 0，但编译后外部 CSS 仍有 **33 个色板外 hex**
   （`violet-700` 默认 `#6d28d9`、`sky-600` `#0284c7`、规范明令禁用的 `#0369a1`、
   `emerald-500` `#10b981`、`pink-600` 等）。同时 `global.css` 用 `!important` 把部分 `sky/violet`
   文字类改成品牌紫，造成「链接紫、按钮天蓝、半迁移状态」与「代码写 sky 渲染成紫」的认知错位。
2. **透明色与阴影/氛围色旁路**：源内仍有 **226 处数字 `rgba()/rgb()` 字面量**（75 个唯一值），
   阴影混用 4 种黑底（纯黑、`#020303` 墨色、`#0f172a` 蓝黑、`#101828` 未声明黑）；环境薄纱只有首页
   4 个令牌收了口（D12 未完成），其余 12+ 页面仍用天蓝/亮紫/薰衣草径向渐变光斑；作品卡悬浮层
   用粉/蓝/紫/棕 4 种 85% 彩色渐变给产品照片染色。
3. **语义层空转与守卫漏洞**：组件 CSS 里仍有约千处 `var(--color-*)` 原语直引和旧别名；SVG 表现属性
   在守卫中被**无条件放行**（色板外 hex 写进 `fill=""` 也不报错）；`var(--ishine-*)` 死引用无源级守卫；
   `check-page-tokens.mjs` 靠手工名单，新建独立页漏加名单就会重演令牌死引用；
   Tailwind `var()` 颜色不带 `<alpha-value>` 导致 `/60` 等透明度类被静默丢弃。

## Expected behavior

- 浏览器实际加载的外部 CSS（`dist/**/*.css`）中，所有 hex 色值 100% 属于 `tokens.css` 色板
  （规范化 3 位/小写后比对），不再出现 Tailwind 默认 `sky/violet/purple/emerald/...` 色值。
- 组件与页面只引用语义 `--ishine-*` 与 Tailwind 语义类（`bg-ishine-*` 等）；改语义色只改 `tokens.css` 第 2 层。
- 数字通道的 `rgb()` / `rgba()` 字面量只出现在 `tokens.css`；组件里需要透明度时用
  `var(--ishine-*)` 或 `rgb(var(--rgb-*) / α)`（通道令牌与原语 hex 由守卫保证一致）。
- 全站只有一套链接/主 CTA 色（品牌紫族）；成功、警示、表单错误各有一个受控语义色，不作装饰彩虹用。
- 所有文字/背景配对满足 WCAG AA（正文 ≥4.5:1，大字 ≥3:1）；基线实测的 31 处 `color-contrast` 节点清零且不新增。
- 旧别名与令牌迁移标注：被取代的决策标 `Superseded by` 保留出处，不删除历史。

## Scope

| 范围 | 文件 |
|---|---|
| 令牌与色板 | `astro/src/styles/tokens.css`、`astro/tailwind.config.mjs`（改为白名单 `theme.colors`）、`astro/src/styles/global.css`（删 `!important` 颜色覆盖、加 `.ishine-ambient-veil`）、`astro/src/styles/critical.css` |
| 组件与页面样式/类名 | `astro/src/**/*.astro`、`astro/src/components/**/*.tsx` 等（仅颜色类、颜色 CSS、`rgba()`、Breadcrumb 错误 variant 与对应遮罩；不动 DOM 层级/文案/i18n） |
| 守卫 | `astro/scripts/check-theme-tokens.mjs`（加固，仍在构建链首位）、`astro/scripts/check-built-colors.mjs`（新增，接在 `astro build` 后）、`astro/scripts/check-page-tokens.mjs`（源码自动发现非 BaseLayout 页 + 自定位路径）、`astro/package.json` 构建链、`astro/scripts/serve-dist.mjs`（本地扁平路由预览修复） |
| 规范与治理 | `docs/COLOR-THEME-SPEC.md`、`.context/task.md`（本文件）、`.context/MEMORY.md`（只追加 + 修正过期条目）、`AGENTS.md`（核对工作协议）、`ops/RUNBOOK.md`（守卫正反测试步骤）、`docs/design-references/develodesign/color-palette.md`（抬头措辞微调：组件用语义层） |

## Constraints

- **不新建 worktree 文件夹、在原来基础上修改**：直接在现有 worktree 目录 `wt-theme`（仓库外机器目录下的
  既有主题工作树）中，基于最新 `origin/main`（含 PR #184 merge commit `57e6727a`）建分支
  `feat/color-theme-spec-v2-2026` 工作。会话配置的工作区目录（`1011-main`）实测是空目录，不放任何代码副本。
- **主 checkout（`1011`）正被其它任务占用**（分支 `content/remozer-case-study-20261216`，大量 messages 未提交改动）：
  全程不碰、不 stash、不 commit、不在其中跑构建。一个 checkout 一个写入者。
- 提交内不得出现盘符绝对路径 / `/Users/` 等（`ops/seo/clean_check.py` R1–R6 在工作树内跑 `--staged` 须 0 命中）。
- 构建必须绿：`cd astro; npm run build` → `✅ all checks passed`，页数与基线 **4,693** 一致。
- **不得为了通过守卫而放宽守卫**；守卫失败先读 `ops/RUNBOOK.md`。
- 语言包（`astro/messages/*.json`）本轮不改：纯 CSS/样式任务，不新增 i18n 键，不改文案。
- SVG 表现属性（`fill=""` / `stroke=""`）保留字面量（浏览器不支持表现属性里的 `var()`），但**必须是色板内值**。
- 行尾保持仓库原有 CRLF（`check-theme-tokens.mjs` 保留 UTF-8 BOM），脚本按 CRLF 写回，避免全文件假 diff。
- 仓库 scratch 脚本放仓库外机器 scratch 目录，不进 git。

## Acceptance criteria

1. `node astro/scripts/check-theme-tokens.mjs` 通过（1 秒内完成）：
   - 非 SVG 处 hex 为 **0**（色板内 hex 也不许写进组件 CSS；仅 `tokens.css` 定义原语）；
   - SVG 表现属性字面量 100% 属于色板（堵上 v1 无条件放行漏洞）；
   - 数字 `rgb()/rgba()` 字面量为 **0**（`rgb(var(--rgb-*) / …)` 放行）；
   - 禁用 Tailwind 色族类（`sky/violet/purple/.../slate` 等）为 **0**；
   - `ishine-*` 类的 `/` 透明度修饰符为 **0**（防止 Tailwind 对 `var()` 颜色静默丢类）；
   - `src/` 内引用的 `var(--ishine-*)` / `var(--color-*)` 全部在 `tokens.css` 有定义（防死引用）；
   - `tokens.css` 内 `--rgb-*` 通道与原语 hex 通道逐一相等。
2. `node astro/scripts/check-built-colors.mjs` 通过：编译产物外部 CSS 的 hex 唯一值 100% 在色板内
   （基线实测 33 个越界 hex → 0），并在 `npm run build` 中紧跟 `astro build` 执行。
3. `check-page-tokens.mjs` 从源码自动发现所有不渲染 `<BaseLayout` 的路由页（含首页、`marketplace` 等 7 页，
   不靠人工维护名单），验证其 `dist` HTML 内联了令牌块；`npm run build` 全绿 `✅ all checks passed`，页数 = 4,693。
4. 对比度实测：在基线测过的**完全相同 URL 集合**（38 桌面 URL + 8 移动 URL）上，本地 preview + axe
   `color-contrast` 违规从基线 **31 节点（10 个桌面页）降到 0 节点**，移动端同样为 0；关键改动页做前后截图
   对比并人工查看，确认无意外布局/可读性退化。
5. 死/错配令牌清理完成：`--color-black`（纯黑）、`--color-slate-950`、`--color-slate-500`、`--color-bright-50`、
   `--color-blue-400` 等 0 引用或违规模板原语移除；误导注释（如 `--ishine-line-muted`）修正或移除；
   `docs/COLOR-THEME-SPEC.md` 同步更新（修正 §1「72→2」笔误、§3.4 veil 映射错写、补全原语与语义表、更新禁用条款与欠账表）。
6. `AGENTS.md` 含英文工作协议（含审美决策与共享记忆要求）；`.context/MEMORY.md` 已追加 v2 长期教训；
   `ops/RUNBOOK.md` 含 `check-theme-tokens.mjs` 正反测试步骤，且实测正向拦截、反向放行均符合预期。
7. `git config core.hooksPath` 指向 `ops/seo/git-hooks`，提交时 pre-commit `clean_check.py --staged` 合计命中 0；
   推送 `feat/color-theme-spec-v2-2026` 后用 `git ls-remote origin` 核对远端 SHA，并开 PR 交由业主合并（不直推 `main`）。

## Explicit assumptions

- **A1｜核心品牌色不重调 hue**（沿用 v1 A1）：`brand-50…900`、灰阶 50–900、`--color-ink`、`#333333` 正文、
  奶油、琥珀、统计卡四原语的 hex 保持不动。本轮收口的是「借用色板的残余 hue + Tailwind 默认色板 + 透明色」，
  不是重新设计品牌主色。`slate` 独立原语（`#64748b`/`#020617`）并入既有 `gray`/`ink`。
- **A2｜令牌原语名保留 `--color-*`**（沿用 v1 A2）：原语层名字不改；语义层为 `--ishine-*`。
  为支持透明度与 Tailwind `<alpha-value>`，允许在原语旁声明配对的 `--rgb-*` 通道令牌（守卫保证二者一致）。
- **A3｜参考色板是「参考」不是「规范」**（沿用 v1 A3）：`docs/design-references/develodesign/` 只记录出处。
- **A4｜业主授予审美判断自主权，范围限非核心装饰色**：业主明确「我信任你的审美和设计」。据此本轮对
  彩虹装饰渐变、产品卡彩色遮罩、客户案例页彩虹主题做品牌色调统一（D26–D29），并逐一记录被否备选。
  若业主想保留其中某项彩色风格，这些改动全部收敛在少量令牌与统一类上，易于回调，不影响三层架构。
- **A5｜功能语义色 ≠ 品牌色**：成功/已认证（success）、警示（caution）、表单错误（danger）是信息语义，
  允许各自保留一个受控代表色（各 1–3 个令牌），但禁止扩成整套 Tailwind 色阶到处装饰。
- **A6｜不动 7 个独立页的页面结构与布局**：继续绕过 BaseLayout、各自内联 `tokensCss`（沿用 v1 A3 范围外与
  `ui-consistency-2026-12-14.md` §6 结论：DOM 重构需独立一轮逐页截图对比）。本轮只统一其色彩与令牌内联。

## Decisions

### v1 历史决策（保留备查；被 v2 取代的已标注，不删除）

| # | 决策 | 理由 / 状态 | 被否决的备选 |
|---|---|---|---|
| D1 | 不重新调色，只把色板收口成自有体系 | 有效（v2 继续遵守，见 A1） | 重新推导品牌 hue |
| D2 | 三层架构：原语 `--color-*` / 语义 `--ishine-*` / 旧别名 | 有效；v2 由 D31 把组件真正迁到第 2 层 | 全部原语改名 `--ishine-*` |
| D3 | 参考色板文档加「参考非规范」抬头 | 有效 | 删掉参考文档 |
| D4 | 语义层用 `--ishine-*` 命名空间 | 有效 | `--sem-*`、`--dsh-*` |
| D5 | 删掉 `--develo-*` 别名与 tailwind `develo` 命名空间 | 有效；v2 D20 进一步删掉 tailwind 默认色板 | 保留 |
| D6 | 把 5 个在用但不在色板的色值提升为正式原语 | 部分有效（品牌 600/700/800/900 保留；琥珀已入 warn；后续 v2 删除未用的 `slate`/`bright`/`blue-400` 残留，见 D32） | 全部吸附既有档位 |
| D7 | 天蓝系并入品牌色 | 方向有效但未做完：v1 只改了 hex 字面量，`sky-*` Tailwind 类仍在产物输出天蓝；v2 D20/D21 补完 | 保留天蓝作信息色 |
| D8 | 单黑：纯黑 `#000000` 收敛到墨色 `#020303` | 方向有效但未做完：`--color-black` 与 `bg-black/*` 仍在；v2 删 `--color-black` 并把 Tailwind `black` 映射到墨色通道（D20/D30） | 保留两套黑 |
| D9 | 对比度下限写成规范条款并修不达标配对 | 有效；v2 用全产物 CSS 守卫 + 38 页 axe 实测把「条款」变成「实测」 | 只写色表 |
| D10 | 统计卡四色保留（暖褐/墨/琥珀红/深紫） | 有效（`.stat-card` 不动；注意 v1 未处理的 `.work-card-overlay` 四色不是统计卡，见 D28） | 统一成品牌阶 |
| D11 | 提示框保留琥珀系，声明 `--color-warn-*` | 有效；v2 D23 扩展左右强调条与深底提示文字档 | 提示框也用品牌紫 |
| D12 | 环境渐变的 4 个色斑收进品牌族 | **部分被 v2 D27 取代（Superseded by D27）**：v1 只改了首页 4 个令牌，`--ishine-veil-support` 实际仍是 `rgba(74,98,211,.08)`（`#4a62d3` 宝蓝，SPEC 却误标对应 `brand-400`），其余 12+ 页面仍有天蓝/紫罗兰光斑 | 保留原蓝粉色斑 |
| D13 | 新增构建守卫 `check-theme-tokens.mjs` | 有效；v2 D33 加固并加产物 CSS 守卫 | 只写文档规则 |
| D14 | 守卫只拦 hex，`rgba()` 暂不拦 | **已取代（Superseded by D24 / D33）**：226 处 rgba 中混有天蓝光斑与 4 种黑底阴影，继续只统计不收口就永远有两套颜色语言 | 一次把 rgba 全收口（v1 顾虑范围失控；v2 已按角色分组后可安全收口） |
| D15 | 6 个独立页 body 底色/文字色统一为语义令牌 | 有效（D31 把其余硬编码原语引用也尽量语义化） | 保持各页各样 |
| D16 | 品牌色阶编号按亮度严格递减（50→900） | 有效 | 沿用 Develo 原编号 |
| D17 | 对比度条款按「是否承担功能识别」分档，不按「是不是线」一刀切 | 有效（修正 `MEMORY.md` 中「UI 描边一律 ≥3:1」的过期简写） | 所有分隔线一刀切 3:1 |
| D18 | 给 `marketplace` 补内联令牌块并加进 `check-page-tokens.mjs` 名单 | 修复本身有效；**手工名单机制由 v2 D33 取代（Superseded by D33 的自动发现）**，避免下一页再漏名单 | 只改页脚颜色绕过 |

### v2 新增决策（含审美与设计判断，附被否备选）

| # | 决策 | 理由 | 被否决的备选 |
|---|---|---|---|
| D19 | 复用既有 `wt-theme` 目录，基于 `origin/main`（`57e6727a`）切 `feat/color-theme-spec-v2-2026`；`.context/task.md`、`.context/MEMORY.md`、`AGENTS.md` 留在该 worktree 共享 | 业主明确「不新建文件夹放待推 GitHub 代码、在原来基础上修改、在 worktree 维护共享记忆」；`wt-theme` 干净且 v1 已合并；主 checkout 有他人未提交改动不可碰 | 新建 `1011-main` 代码副本或新 worktree（业主明确否决）；在 `1011` 主 checkout 直接改（违反 one writer per checkout） |
| D20 | Tailwind 配置用顶层 `theme.colors`（替换而非 `extend`）只保留 `brand`（50–900 纯原语阶）、`gray`、`neutral`（兼容别名→gray）、`ink`（`DEFAULT`/`900`）、`ishine`（全量语义类）、`white`、`black`（映射墨色 `--rgb-ink`）、`transparent`、`current`；移除 `brand` 内 `primary/blue-*/bright-50/cream-*` 等别名；源码把 `sky/violet/purple/fuchsia/pink/rose/indigo/blue/cyan/emerald/green/red/amber/slate` 类全部替换成语义/gray 类；守卫禁止这些色族类再出现 | 源文件 hex=0 但产物 CSS 有 33 个越界 hex，根因就是 Tailwind 默认色板 + 类名不含 hex；白名单色板从根上让 `bg-sky-600` 无法生成 CSS，守卫再兜住源码类名防「静默无样式」 | ① 在 config 里把 `sky`/`violet` 映射到品牌色而不改源码（代码写 `bg-sky-600` 渲染成紫，认知错位继续潜伏）；② 把 sky/violet 收编成官方辅助色板（违反 D7 单一链接/主色） |
| D21 | 主 CTA、按钮、链接、选中态、步骤数字徽标、焦点描边统一引用品牌语义（`bg-ishine-surface-brand` / `text-ishine-text-brand` / `border-ishine-line-brand` 等，hover 用 `-brand-hover`）；删除 `global.css` 全部颜色 `!important` 覆盖 | 现状 `text-sky-700` 被 `!important` 刷成紫而 `bg-sky-600` 按钮是天蓝，视觉割裂；白字压 `#0284c7` 实测仅 4.09:1 不达 AA，换品牌主色后 6.14:1；去掉 `!important` 后规则透明可预测 | 保留 `global.css` 覆盖层（隐性双主题，新人无法靠类名判断颜色）；所有交互态也保留天蓝作「信息色」（违反 D7） |
| D22 | 新增唯一受控成功绿原语 `--color-success: #047857`，语义 `--ishine-surface-success`（实心徽标底，配白字 5.48:1，不另造无使用的 text-success 令牌）；「FDA Cleared」徽标与包装跌落测试通过徽标走它，装饰圆点与周期/指标数字归品牌语义；装饰性 `bg-emerald-600` CTA 按钮归品牌色 | 合规认证标识是 B 端制造站的正当信息语义（A5），但 Tailwind `emerald-500` 白字 2.53:1、`emerald-600` 白字 3.76:1、`text-emerald-600` 3.76:1 全不达 AA；一个深绿原语同时通过文字与底色双向 AA | ① 保留 Tailwind emerald 全套 7 阶（绿阶泛滥且多档对比度不达标）；② 认证徽标也改品牌紫（丢失绿色「通过/合规」直觉） |
| D23 | 琥珀警示统一走 `warn-amber` 原语与 `--ishine-surface-caution`/`--ishine-text-caution`/`--ishine-line-caution`，新增 `--ishine-line-caution-strong`（`warn-amber` `#92400e`，4px 左侧强调条/强描边）与 `--ishine-text-caution-on-dark`（`warn-amber-border` `#fde68a`，深底警示说明文字，对墨底 ~14:1）；表单/聊天错误文字新增 `--ishine-text-danger: var(--color-accent-ember)`（`#bf3918`，白底 5.51:1），修订规范 §6 允许 ember 作 `--ishine-text-danger` | 警示需要一眼可辨且对比达标；`amber-500` 左侧条在浅奶油底上太弱，`#92400e` 清晰；错误文字复用已有暖朱红 ember 而不引入第七种红，同时让「统计卡 ember」与「错误 danger」两个语义角色共指一个原语（这正是三层架构的意义） | ① 新增独立 Tailwind red 色阶（多一个红色 hue）；② 表单错误也用琥珀字（错误与提示分不清）；③ `amber-*` 整族在 config 统一映射而不按角色改源码（`amber-200` 在浅底是边框、在深底却是文字，整族映射会撞角色） |
| D24 | 数字 `rgb()/rgba()` 字面量在 `tokens.css` 外全面禁止（守卫拦截 `rgb(`/`rgba(` 后紧跟数字的写法），放行 `rgb(var(--rgb-*) / α)` 与 `var(--ishine-*)`；阴影的 4 种黑底（`#000`、`#020303`、`#0f172a`、`#101828`）统一为 `--rgb-ink` 墨色通道，13 个杂乱 alpha 档归并为 5 档阴影色令牌 `--ishine-shadow-color-xs/sm/md/lg/xl`（0.06/0.10/0.15/0.20/0.28），品牌聚焦光圈单设 `--ishine-shadow-brand-glow`（brand-500 / 0.22） | 阴影色相差 0.01–0.02 alpha 在视觉上是噪音而非信息；统一墨色基底下沉灰不发蓝、不偏纯黑，改全站阴影浓淡只需改 5 个令牌；保留 `rgb(var(--rgb-cream-50)/0.92)` 这类写法可让一次性渐变停靠点引用令牌通道而无需造 10 个一次性令牌 | ① 每个原 alpha 各建一个 rgba 令牌（20+ 令牌只是换位置存数字，没治理）；② 用 `color-mix(in srgb, var(--color-ink) 15%, transparent)`（现代浏览器可用，但长字符串挤占组件 CSS 且无法直观读 alpha 百分比，本轮选等价的 `rgb(var(--rgb-ink)/α)`）；③ 保留 `15,23,42` 蓝调阴影与墨色混用（同一页深浅卡阴影色温不一致） |
| D25 | 玻璃、悬浮、遮罩、行悬停与深底描边收成语义令牌：`--ishine-surface-glass`（白 0.10，吸收 .08/.1）、`--ishine-surface-frosted`（白 0.85，吸收 .72/.8/.85 渐变羽化与吸顶毛玻璃）、`--ishine-line-on-dark`（白 0.15，吸收 .1/.15/.2）、`--ishine-line-on-dark-strong`（白 0.35，吸收 .3/.5）、`--ishine-surface-hover`（墨 0.04，48 处行/选项悬停）、`--ishine-surface-scrim`（墨 0.55 视频控件底）与 `--ishine-surface-scrim-hover`（墨 0.75）、`--ishine-surface-scrim-soft`（墨 0.15，导航下拉遮罩） | 同一角色的玻璃边框 `.1/.15/.2` 并存、吸顶栏白 `.8` 与浮标白 `.8/.85` 并存是典型未收口漂移；视频播放钮在 `HeroVideo` 用 `17,24,39` 而在首页用 `2,3,3`（同组件两套底色），统一后跨页一致 | 保留每个原 alpha 独立令牌（令牌表膨胀且仍是无角色数字） |
| D26 | 深底上的品牌点缀小标题/眉题用新增语义 `--ishine-text-on-dark-accent`（`brand-300` `#c6bff8`，压墨色 12.01:1、压 `#0f172a` 10.38:1）替代 `text-sky-300` 冰蓝；品牌实底横幅上的浅文字用新增 `--ishine-text-on-brand-muted`（`brand-100` `#edebfc`，压品牌主色 5.23:1）替代 `text-sky-100`（基线实测压 sky-600 仅 3.56:1 不达标） | 深底 kicker 用品牌浅紫既保留冷暖对比点缀又落回品牌族；品牌横幅副文案用品牌 100 档比纯白柔和且稳稳过 AA | 深底点缀一律纯白（少了层次）；继续用 `gray-300` 作横幅浅字（无品牌色倾向） |
| D27 | 环境薄纱 `--ishine-veil-*` 全站统一为品牌阶 4 档：`brand`→`brand-500`/0.09、`support`→`brand-600`/0.08、`deep`→`brand-700`/0.08、`strong`→`brand-800`/0.08（修正 SPEC §3.4 把 support 错写为 brand-400/`74,98,211` 的问题）；12+ 页面重复的 `bg-[radial-gradient(...rgba(56,189,248)...)]` 天蓝/紫罗兰任意值类抽成 `global.css` 统一类 `.ishine-ambient-veil`（引用 veil 令牌），首页独立内联样式直接引用 `--ishine-veil-*` | 兑现并完成 v1 D12：低透明环境下紫罗兰/靛蓝渐变依然柔和高级，但色相连贯，不再出现一块页面泛天蓝、一块泛亮紫；抽成共享类比 12 份 180 字符 Tailwind 任意值更干净且减少 HTML 体积 | ① 保留天蓝+亮紫双色光斑（与品牌紫色相脱节）；② 保留各页不同渐变方向各自写任意值（难治理、HTML 臃肿 —— 统一类已够） |
| D28 | 作品卡悬浮遮罩去彩色滤镜：`.work-card-overlay` 的粉 `rgba(236,72,153,.85)`、蓝 `rgba(30,64,175,.85)`、紫 `rgba(124,58,237,.85)`、棕 `rgba(180,83,9,.85)` 4 种渐变（首页、团队页与 4 个独立服务页共 6 页 × 4 张 = 24 处内联 style）统一为 `--ishine-gradient-work-scrim`（`linear-gradient(0deg, rgb(var(--rgb-ink)/0.45) 0%, rgb(var(--rgb-ink)/0) 60%)`），移除外联内联 style、写进 CSS 类 | 卡片内的 tag 与 h3 本就已经压在**实心墨色胶囊**（`--ishine-surface-inverse`，白字 20.65:1）上，彩色外层渐变对文字可读性零贡献，只会在 hover 时给产品外壳照片染上粉/蓝/紫/棕色偏——B 端买家看产品图时，外壳本色保真比彩色滤镜重要 | ① 保留四色客户滤镜（染色产品图、多 4 个越界饱和色）；② 完全去掉 hover 遮罩（页面少一层悬停反馈层次） |
| D29 | 客户案例页（`clients/[slug]` 4 主题）与服务页彩虹卡片改用**品牌色调梯度**（同 hue 族内深浅变化）而非彩虹 hue 变化：案例 `heroGradient` 统一为深品牌渐变（如 `from-ishine-surface-brand-active to-ishine-surface-brand-deep` / `-dark`，白字 ≥7.5:1），`accentBg`→`bg-ishine-surface-brand`、`accentText`→`text-ishine-text-brand`、`softBg`→`bg-ishine-surface-tint`、`heroTextAccent`→`text-ishine-text-on-brand-muted`；服务卡片 3 组品牌族渐变交替，hero 标题渐变字统一 `from-brand-600 to-brand-800`（浅底各停靠点 ≥7.5:1） | 现状 ku2 案例是紫渐变 hero 配蓝色按钮、Costco 是蓝渐变 hero 配紫色链接（global.css 刷的）、玫瑰案例 `text-rose-600` 压 `bg-rose-50` 4.28:1 不达标；彩虹渐变标题与多色图标块是通用模板感来源，品牌色调梯度既保留相邻卡片差异又只有一个品牌 | ① 把 4 个客户色相收编为「分类色板」（客户品牌色不等于 iShine 品牌色，且破坏单一主 CTA 规则）；② 所有卡片同一纯色无渐变（扁平单调） |
| D30 | Tailwind 色板透明度机制：原语类（`brand`/`gray`/`neutral`/`ink`/`white`/`black`）在 config 用 `rgb(var(--rgb-*) / <alpha-value>)`；语义 `ishine` 类直接用 `var(--ishine-*)` 且守卫禁止 `ishine-*/数字` 斜杠类；`tokens.css` 补对应 `--rgb-*` 通道令牌，守卫强制核对通道与 hex 一致 | CLI 实测 `var()` 字符串颜色带 `/` 修饰符会被 Tailwind **静默整类丢弃**（基线已有 `bg-neutral-50/60` 等 4 处因此失效），而 `<alpha-value>` 同时修好 `/` 修饰符与 `from-*` 渐变的同色透明终点；禁止 `ishine-*` 斜杠类可避免为每个语义令牌再维护一份易漏改的 RGB 别名 | 每个 `--ishine-*` 令牌都配套维护 `--ishine-*-rgb`（双份通道定义，改色漏改一处就悄悄跑偏） |
| D31 | 组件 CSS 中原语直引与旧别名在**色值 100% 相等**前提下按属性上下文迁到 `--ishine-*`：`color:--color-white`→`--ishine-text-on-dark`、`background:--color-white`→`--ishine-surface-raised`、`color:--color-ink`→`--ishine-text-strong`、`background:--color-ink`→`--ishine-surface-inverse`、`--color-primary`（按属性映射 `surface-brand`/`text-brand`/`line-brand`/`focus-ring`）、旧别名 `--text-color/--border-color/--lighter-text-color/--section-bg`→对应 `--ishine-*`；`neutral-*` Tailwind 类保留不批量改名 | 只有迁移后改 `--ishine-*` 才能真正全站换肤；「色值完全相等才迁」保证这一步**零像素变化**。`neutral` 已是 gray 同值别名，不为改名而改 ~1500 处类名 | 把不同 hex 的原语强行吸附到最近语义（会暗改正文灰度/边框深浅，混进视觉变更）；`neutral` 全量改 `gray`（零视觉收益的大 diff） |
| D32 | 修复结构性角色错配并清理死/错名令牌：① `return-policy`、`privacy-policy` 浅色页误传 `Breadcrumb variant="dark"` 导致白字压 `#f9fafb` 仅 1.02:1 → 改回默认 `light`；② `ArticleToc` `.art-toc__no`（gray-500 压 brand-50 = 4.26:1）改 `--ishine-text-muted`（gray-600）；③ `packaging-logistics` `figcaption`（gray-500 压 gray-100 = 4.34:1）与 `ipl-for-brands`/`blog` 的 `text-neutral-400` 小字改用对比达标的 `muted`/`subtle` 语义（按压底 ≥4.5:1）；④ 导航下拉 `.nav-sky-overlay` 的奶灰 `rgba(156,163,175,.3)` 改为 `--ishine-surface-scrim-soft`（墨 0.15）；⑤ 删除/归并 0 引用的越界残留原语 `--color-black`、`--color-slate-950`、`--color-slate-500`、`--color-bright-50`、`--color-blue-400` 及 `brand.blue-*` 等别名，修正或移除误导的 `--ishine-line-muted` | ①–③ 都是规范明文禁止或隐形文字，但源 hex 守卫查不到（它们用的是 Tailwind 类或灰阶压彩底）；④ 原灰 400 30% 压白后明度只降约 6%，像奶雾而不是聚焦遮罩，墨色 15% 干净聚焦；⑤ 死原语与「名叫 muted 实际比 default 深」的注释留着只会误导下一位 | ① 给 `variant="dark"` 的桌面 `<ol>` 补深色底（把浅色政策页顶上加一条突兀黑条，治标）；② 保留死原语「以防万一」（v1 已证明无引用原语只是认知负担） |
| D33 | 守卫 v2 双层 + 源码自动发现 + 正反测试：源级 `check-theme-tokens.mjs` 在构建链首位 <2s 检查 8 条（D33 验收 1 全部项）；新增 `check-built-colors.mjs` 紧跟 `astro build` 只扫 `dist/**/*.css`（约 15 个文件，<2s），断言产物 hex 100% ∈ 色板；`check-page-tokens.mjs` 改为从 `src/pages` 源码找不含 `<BaseLayout` 标签的路由页（排除注释里的字样），映射到 `dist` 对应 `.html` 检查内联令牌块与 `--max-w-page`，路径按脚本自身位置解析；在 `ops/RUNBOOK.md` 写明正反测试并实测 | v1 已证明「扫源 hex」拦不住 Tailwind 类与 rgba；全量扫 4,693 个 HTML 内联样式实测 >120s 会拖垮构建，而外部 CSS 是 Tailwind 泄漏的唯一出口（内联 `tokensCss` 来自 `tokens.css` 自身，组件 `<style>` 由源级守卫把住），所以产物守卫只扫 `.css` 又快又准；源码自动发现独立页根治「新增独立页忘加名单」 | 每次构建全量扫描 4,693 个 HTML 的所有 style 属性与标签（实测超过 120 秒，不可接受）；把 `check-page-tokens` 继续靠人工加路径（2026-12-14 与 2026-12-27 两次漏网已经证明人工名单必漏） |
| D34 | 修最后两类静态守卫与常规抽样漏掉的残余对比度：① 浅色上的 `text-neutral-400` 小字（`ipl-for-brands` 工具标签×3 与注释、`blog` 作者标签与浅色 chip）改 `text-ishine-text-muted`；② `careers` 深底招聘行动区主按钮文字被 `.careers-page a{color:inherit}`（特异性 0,1,1）压过 `.careers-apply-cta`（0,1,0）继承成墨色压品牌紫仅 3.36:1 → 按钮规则改为 `.careers-page .careers-apply-cta` 让白色 `text-on-dark` 生效（6.14:1） | 第 2 次构建后实测 38 页 axe 从 31 降到 4（全是 text-neutral-400），额外扫改过模板又发现 careers 1 处墨字压紫底；浏览器 computed style 与 specificity 分析证实是 CSS 级联覆盖而非令牌值错误 | 给 `color` 加 `!important`（继续累积优先级战争）；改 `.careers-page a` 全局链接色（影响正文普通链接） |

## State

### Done & verified（v2 已在本地全部实现并实测通过）

- [x] 分支与环境：在既有 `wt-theme` 目录基于 `origin/main`（PR #184 已合并）建分支 `feat/color-theme-spec-v2-2026`；
      未新建任何代码目录/worktree；主 checkout `1011` 的未提交改动全程未碰；未修改任何 i18n 文案或消息包。
- [x] 令牌层 v2 落地（`tokens.css`）：32 个 `--color-*` hex 原语 + 24 对配对 `--rgb-*` 通道；补齐玻璃/毛玻璃/遮罩/
      hover/阴影五档/成功/危险/深底点缀与品牌底浅字等语义令牌；移除 `--color-black`、`slate-*`、`bright-50`、`blue-400`
      等死/越界原语；修正 veil-support 实值与错误注释。`tailwind.config.mjs` 改白名单 `theme.colors` 并用
      `<alpha-value>` 修复斜杠透明度与渐变透明终点；`global.css` 删除全部颜色 `!important` 覆盖并新增浅/深底环境薄纱类。
- [x] 源码收口：62+ 个文件类名与样式迁移；非白名单 Tailwind 色类 **454 → 0**；非 SVG 处 hex（含色板内 hex）**0**；
      数字 rgba/rgb **226 → 0**；SVG 表现属性 250 处字面量 100% 属于色板（含原 rgba fill 转令牌通道写法 6 处）；
      颜色 `var(--color-*)`/`var(--ishine-*)` 死引用 **0**；原语直引从约千处降至 **158** 处（均为有定义的色板原语或第 3 层旧别名）。
- [x] 对比度与结构性错配修复：除批量色类归位外，修复 `Breadcrumb` 在浅色页误用 `variant="dark"`（1.02:1 隐形字）、
      `ArticleToc` 数字胶囊（4.26 → 5.47:1，用 `text-brand`）、包装图注（4.34 → 6.87:1）、`text-neutral-400` 浅底小字、
      `careers` 主按钮被 `.careers-page a` 特异性压成墨字压紫底 3.36:1（改为 `.careers-page .careers-apply-cta` → 白字 6.14:1）；
      并把一处深底误改回正确的 `text-on-dark-subtle`（深底用浅字）。
- [x] 三道构建守卫落地并接入 `astro/package.json`：`check-theme-tokens.mjs`（源级 8 规则 + --rgb 通道校验）、
      `check-built-colors.mjs`（紧跟 astro build 扫产物外部 CSS hex）、`check-page-tokens.mjs`（源码 `<BaseLayout` 标签自动发现 7 独立页）；
      `npm run selftest:theme-guards` **20 个正反用例全部符合预期**（含 #0000 全透明放行、#0008 私货 alpha 拦截）。
- [x] 完整生产构建（第 4 次终验）：`cd astro; npm run build` → `✅ all checks passed`，`BUILD_EXIT=0`；
      HTML 页数 **4,693**（基线 4,693 一致）；产物 15 个外部 CSS 共 62 处 hex **越界 = 0**（基线越界唯一 hex 33 个 → 0）；
      `astroAssetSize` **803.9 KB**（基线 809.4 KB，更小）；`maxCssChunk` 58.4 KB（+2.1%）；标题超标 0/0、描述超标 1/1 未变差；
      非 Netlify 环境按预期跳过 IndexNow 推送。36 个源码 `ishine-*` 类与动态 theme 类经核对均在编译后 CSS 有规则。
- [x] 真实 Chromium axe 终验（本地 `serve-dist` 加载最终 `dist`，与基线同一 URL 清单）：
      桌面 **38/38 个 URL 为 0 处 color-contrast**（基线为 **31 处、分布 10 页**）；移动端固定 8 URL + 额外 3 URL **共 11 个全为 0**；
      额外验证 careers **0**；另对 57 个改过/相关页面模板做广撒网复扫也是 **0**。测完已关闭预览服务器（4327 端口无监听残留）。
- [x] 前后截图与视觉审阅：38 张同机位截图对比，所有全页截图高度与基线逐像素一致（零布局位移）；人工查看了
      `product-design`、`about/company-profile`、`client-ku2` 等改前改后图，确认品牌紫统一且文字清晰（本地预览 logo 图在基线与改后同样未加载，属既有本地静态资源怪癖，与本轮无关）。
- [x] 提交与推送：主体提交 `ef0b9506`（78 文件，pre-commit 与 pre-push 钩子均通过、`clean_check.py --staged` 命中 0），
      显式 refspec 推送后 `ls-remote` 与本地 SHA 一致；已通过 GitHub API 开出 **PR #185**（base `main`）。
- [x] 文档与共享记忆：`docs/COLOR-THEME-SPEC.md` v2.0 全量重写（与 `tokens.css` 交叉核对 0 令牌遗漏）；`AGENTS.md`
      英文工作协议补全干净版（含 Treat the latest user instructions as authoritative 与审美决策/共享记忆条款）及 v2 守卫说明；
      `.context/MEMORY.md` 追加 v2 长期经验与 git 身份配置坑、修正 UI 描边过期简写；`ops/RUNBOOK.md` 补色彩守卫自测步骤；
      参考色板抬头措辞微调；顺带修复本地预览 `serve-dist.mjs` 扁平路由目录同名回退。
- [x] 顺带修复共享 git 配置：仓库级 `user.name`/`user.email` 曾被写坏为字面 `--show-origin`（导致 v1 提交作者畸形），
      已 unset 两个坏的仓库级覆盖项使其回退到用户全局 `.gitconfig`。

### Remaining

- 业主审阅并合并 PR #185（https://github.com/WHONOTDESIGNIT/1011/pull/185，分支 `feat/color-theme-spec-v2-2026`）。
- PR 合并部署到 Netlify 后线上抽查若干页面计算样式与颜色表现。

### Blockers

（none）

### Unresolved questions（留给业主合并前/后决定，不阻塞本轮）

- 6 个绕过 BaseLayout 页面的 chrome/标记结构是否另开一轮抽成共享组件（`ui-consistency-2026-12-14.md` §6 已建议
  独立一轮并逐页截图对比；本轮按 A6 不碰结构）。
- D28/D29 对作品卡彩色遮罩与客户案例四色主题做了品牌统一；若业主希望保留「客户品牌色点缀」作为编辑特色，
  可在收到反馈后用 `--ishine-*` 令牌形式有节制地恢复个别受控色调（不需要回到 Tailwind 默认色板）。

## Dead ends

| 尝试 | 为什么失败 |
|---|---|
| （v1）用 `#hex` 通用正则盘点色值 | 把 CSS id 选择器 `#back-to-top` 误判成 `#bac`；改负向前瞻 `(?![0-9a-zA-Z_-])` |
| （v1）用「最近邻亮度」自动吸附越界色值 | 纯亮度距离把 `#e7e5ef` 吸到琥珀边框 `#fde68a`（色相错位）；按角色人工定映射 |
| （v1）在 SVG 表现属性里写 `var()` | 浏览器不支持；保留字面量但 v2 强制字面量 ∈ 色板 |
| （v1）把「UI 描边 ≥ 3:1」写成无条件条款 | 会把纯装饰分隔线逼成视觉噪音；按是否承担功能识别分档（D17） |
| （v1）只信生产站 axe 结果就收工 | 生产与本地 `dist` 可能不是同一份代码；且手工挑 11 页复扫漏掉了本轮基线中另外 10 页的 31 处违规 |
| （v1）只靠源文件 hex 守卫证明「全站无越界色」 | Tailwind `sky/violet/purple/emerald` 类名不含 hex，编译后照样往外部 CSS 注入 33 个越界 hex；必须同时管类名与编译后 CSS |
| （v2 侦察）Tailwind `var()` 颜色直接配 `/` 透明度修饰符 | Tailwind 3.3 CLI 实测静默不生成该类；`from-*` 还会把透明终点退成 `rgb(255 255 255 / 0)`。用 `<alpha-value>` + RGB 通道令牌解决 |
| （v2 侦察）`node -e` 内联长脚本（含正则反斜杠） | Git Bash 双引号吞掉一层反斜杠导致语法错误；一律写 `.mjs` 文件到仓库外 scratch 再 `node` 跑 |
| （v2 侦察）产物扫描时内层循环反复读取 CSS、或全量读 4,693 个 HTML 的内联 `<style>` | HTML 总量达 GB 级，扫描超过 120–300s；产物 hex 守卫只扫 `dist` 的外部 `.css`（内联块来源已由 tokens.css 与源级守卫覆盖），单次 <2s |
| （v2 侦察）`serve-dist.mjs` 默认目录分支查 `index.html` | `flatten-html.mjs` 把 `services/index.html` 拍平成 `services.html`，与目录 `services/` 并存导致本地 `/services` 404；优先回退同级 `<name>.html` |
| （v2 第 1 次全量构建）Tailwind `ringColor.DEFAULT` 写 `var(--ishine-focus-ring)` | Tailwind `corePlugins.js` 对 ringColor.DEFAULT 用 `withAlphaValue` 处理，纯 `var()` 解析失败会静默退回默认蓝 `rgb(147 197 253 / .5)` 写进基础变量；改为 `rgb(var(--rgb-brand-500) / <alpha-value>)` 后默认 ring 变量走品牌通道 |
| （v2 第 1 次全量构建）产物守卫未区分 `#0000` 与有色 hex | Tailwind 阴影/环工具用 `0 0 #0000`（alpha=00）作零阴影占位符，54 处全是它导致产物守卫首轮 exit 1。按 alpha 两位全 0 = `transparent` 精确放行（alpha 非 0 的 `#0008`/`#563cfa80` 仍拦，并加 2 个正反自测锁死） |
| （v2 第 3 次构建后）把两枚同名 `text-neutral-400` 不分底色统一改成深色 `text-muted` | 其中一枚在 `ipl-for-brands` 深底 `ink-900` 上原本用浅灰是达标的（约 7:1），盲改后变成深字压深底 2.36:1；被复扫 axe 抓回，改用语义正确的 `text-ishine-text-on-dark-subtle`（灰 400 原色、语义深底档）。同名类名在不同底色上角色不同，必须逐底色核对或用浏览器 axe 兜底 |
