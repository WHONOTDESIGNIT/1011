# iShine 色彩主题规范

> 本文件是 iplmanufacturer.com 的**色彩规范正文**。
> 色值事实源：`astro/src/styles/tokens.css`。
> 守卫：源级 `astro/scripts/check-theme-tokens.mjs`、产物级 `astro/scripts/check-built-colors.mjs`、
> 独立页令牌 `astro/scripts/check-page-tokens.mjs`；正反自测 `npm run selftest:theme-guards`。
> 参考色板（Develo Design）在 `docs/design-references/develodesign/`，那是**参考与出处**，不是本站规范。
>
> 版本 2.0 · 2026-12-28（1.0 由 PR #184 于 2026-12-27 合并；2.0 在同一体系上收口 Tailwind 色板旁路、透明色与语义层）

---

## 1. 这份规范解决什么问题

### 1.0 轮之前与 1.0 轮的成果

1.0 改版前，`astro/src/` 下有 **72 个唯一色值、612 处硬编码**，其中 **47 个越界色值**分属五套互不知情的
颜色语言（Develo 参考色板、手搓薰衣草灰阶、第二套中性灰、Tailwind 天蓝、品牌外暖色）。

1.0 轮（v1）建立了三层令牌与源级 hex 守卫，把源内越界 hex 清零（47 → 0）、非 SVG hex 硬编码清零，
并把 4 处已知不达标配对修好、补上了 `marketplace` 的内联令牌块。

### 1.0 遗留的三个真实旁路（v2 实测发现）

1. **Tailwind 默认色板后门**：源文件 hex 为 0，但 `bg-sky-600`、`text-violet-700`、`bg-emerald-600` 等
   类名不含 hex，编译后往外部 CSS 注入了 **33 个色板外 hex**（含规范明令禁用的 `#0369a1`）。
   同时 `global.css` 用 `!important` 把部分 `text-sky-700`/`text-violet-700` 刷成品牌紫，形成
   「链接已紫、按钮仍天蓝」和「代码写 sky、屏幕显示紫」的半迁移状态。
2. **数字透明色与装饰彩虹**：`src/` 内仍有 **226 处数字 `rgba()` 字面量**（75 个唯一写法），阴影黑底混用
   `#000000`、`#020303`（墨色）、`#0f172a`（蓝黑）、`#101828`（未声明黑）四种；环境薄纱只有首页收了口，
   其余 11 处光斑容器仍是天蓝/亮紫/薰衣草色；作品卡 hover 遮罩用粉/蓝/紫/棕 4 种 85% 彩色渐变给产品照片染色。
3. **守卫与语义层空转**：SVG 表现属性里的 hex 被守卫无条件跳过（色板外 hex 也能过）；组件 CSS 里仍有约千处
   `var(--color-*)` 原语直引，改 `--ishine-*` 不动页面；`check-page-tokens.mjs` 靠手工路径名单；
   Tailwind 配置中 `var()` 颜色配 `/` 斜杠透明度类会被静默整类丢弃（基线已有 4 处因此失效）。

### v2 收口后的实测结果

| 指标 | 1.0 轮后（基线） | 2.0 轮后（本轮实测） |
|---|---|---|
| 组件非 SVG 处 hex 字面量（含色板内 hex） | 0（但守卫仍允许色板内 hex） | **0**（守卫强制为 0） |
| SVG 表现属性色板外 hex | 守卫不检查（漏洞） | **0**（250 处 SVG 字面量 100% 在色板） |
| `tokens.css` 外数字 `rgb()/rgba()` 字面量 | 226 处 | **0**（守卫强制为 0） |
| 编译产物外部 CSS 色板外唯一 hex | **33 个** | **0**（15 个 CSS 共 62 处 hex 全在色板，产物守卫强制为 0） |
| Tailwind 默认色族类（`sky/violet/emerald/...`） | 454 处（枚举 113 个唯一类） | **0**（配置层已移除 + 源守卫拦截） |
| 白名单原语 hex 数 / `--rgb` 配对通道 | 36 / 0 | **32 / 24**（通道与原语 hex 一致性由守卫保证） |
| 同批 38 桌面 URL 实测 axe `color-contrast` 节点 | **31 处（分布 10 页）** | **0**（38/38 页归零；另测 careers 页与 57 页模板补充扫描也均为 0） |
| 同批 8 移动 URL 实测 axe `color-contrast` 节点 | 0 | **0**（固定 8 移动 URL + 额外 3 移动 URL 共 11 个全为 0） |

---

## 2. 令牌架构与 Tailwind 白名单

```
第 3 层  旧别名     --text-color / --border-color / --color-primary / --blog-* / --primary-color …
                    历史名字，指向第 2 层；仅为兼容旧引用保留，新代码一律不用
                    ↓
第 2 层  语义层     --ishine-*
                    回答「这个颜色拿来干什么」。组件 CSS 颜色角色的首选层；
                    Tailwind 里对应 bg-ishine-* / text-ishine-* / border-ishine-* 等类
                    ↓
第 1 层  原语层     --color-*（唯一允许出现 hex 的地方）
                    以及配对的 --rgb-* 通道（如 --color-brand-500: #563cfa 配 --rgb-brand-500: 86 60 250）
```

**Tailwind 配置的角色（`astro/tailwind.config.mjs` 用顶层 `theme.colors` 替换默认色板，不是 `extend`）**：

| Tailwind 色族名 | 指向 | 是否允许斜杠 `/` 透明度（如 `/20`） | 说明 |
|---|---|---|---|
| `brand-{50…900}` | `rgb(var(--rgb-brand-*) / <alpha-value>)` | ✅ 支持 | 品牌原语色阶：用于色调渐变停靠点、浅品牌描边（`border-brand-200`）等无专属语义名的场景 |
| `gray-{50…900}` | `rgb(var(--rgb-gray-*) / <alpha-value>)` | ✅ 支持 | 中性灰原语色阶 |
| `neutral-{50…900}` | 与 `gray` 完全同值 | ✅ 支持 | **兼容别名**（保留避免千处类名无收益改名）；新代码用 `gray` 或 `ishine` |
| `ink` / `ink-900` | `--rgb-ink` / `--rgb-ink-900` | ✅ 支持 | 墨色原语类（历史高频使用保留） |
| `white` | `rgb(var(--rgb-white) / …)` | ✅ 支持 | 白色 |
| `black` | `rgb(var(--rgb-ink) / …)` | ✅ 支持 | **映射到墨色 `#020303` 通道**，不再输出纯黑 `#000000`（单黑规则） |
| `ishine`（`surface.*` / `text.*` / `line.*` / `accent.*`） | `var(--ishine-*)` | ❌ **禁止**（守卫拦截） | 语义类。需要半透明白/墨时用 `glass`、`frosted`、`scrim`、`on-dark` 等专用语义令牌 |
| `transparent` / `current` | 关键字 / `currentColor` | — | 系统色 |
| 其余一切 Tailwind 默认色族（`sky`、`violet`、`purple`、`pink`、`rose`、`emerald`、`amber`、`slate` 等） | **不存在** | — | 从配置层删除，写了也不会生成 CSS；源级守卫同时报错，拒绝静默丢样式 |

---

## 3. 原语色板（唯一允许出现 hex 的 32 个 `--color-*`）

以下亮度与对比度全部按 WCAG 2.x 相对亮度公式实算（墨底 = `--color-ink` `#020303`）。

### 3.1 品牌阶（10 个；亮度严格递减）

| 令牌 | 值 | 相对亮度 | 白底 | 墨底 | 角色 |
|---|---|---|---|---|---|
| `--color-brand-50` | `#f3f0ff` | 0.886 | 1.12 | 18.41 | 品牌淡紫底（`surface-tint`） |
| `--color-brand-100` | `#edebfc` | 0.844 | 1.17 | 17.59 | 品牌淡紫底深一档 / 品牌实底浅字（`text-on-brand-muted`） |
| `--color-brand-200` | `#e8e7ef` | 0.805 | 1.23 | 16.82 | 品牌淡紫底三档 / 浅品牌卡片描边（Tailwind `border-brand-200`） |
| `--color-brand-300` | `#c6bff8` | 0.560 | 1.72 | 12.01 | 品牌浅紫描边（`line-brand-soft`）、深底眉题点缀字（`text-on-dark-accent`） |
| `--color-brand-400` | `#a1ace3` | 0.426 | 2.20 | 9.37 | 品牌中间过渡调（原语色阶保留档；hue 偏蓝紫，见 §9） |
| `--color-brand-500` | `#563cfa` | 0.121 | **6.14** | 3.37 | **品牌主色**：主 CTA、链接、焦点环、选中态 |
| `--color-brand-600` | `#4a2fe0` | 0.089 | 7.57 | 2.73 | 品牌 hover（`surface-brand-hover` / `text-brand-hover`） |
| `--color-brand-700` | `#3a28c9` | 0.066 | 9.03 | 2.29 | 品牌 active / 深渐变停靠点（`surface-brand-active`） |
| `--color-brand-800` | `#1a2175` | 0.026 | 13.83 | 1.49 | 深色品牌底（`surface-brand-deep`） |
| `--color-brand-900` | `#330d6b` | 0.021 | 14.89 | 1.39 | 最深品牌紫底（`surface-brand-dark`） |

编号规则：**数字越大越深**，50→900 严格单调。已移除 `blue-200`/`blue-400`/`blue-800` 等名实不符的混排编号。

### 3.2 中性灰阶（10 个，全站唯一灰阶）

| 令牌 | 值 | 相对亮度 | 白底 | 角色 |
|---|---|---|---|---|
| `--color-gray-50` | `#f9fafb` | 0.955 | 1.05 | 页面底（`surface-page`） |
| `--color-gray-100` | `#f3f4f6` | 0.904 | 1.10 | 次级分区底（`surface-sunken`） |
| `--color-gray-200` | `#e5e7eb` | 0.798 | 1.24 | 默认描边（`line-default`） |
| `--color-gray-300` | `#d1d5db` | 0.663 | 1.47 | 强描边 / 深底次级文字（`line-strong` / `text-on-dark-muted`） |
| `--color-gray-400` | `#9ca3af` | 0.364 | 2.54 | 中性强描边（`line-muted`）/ 深底三级文字（`text-on-dark-subtle`） |
| `--color-gray-500` | `#6b7380` | 0.169 | 4.78 | 三级文字（`text-subtle`，仅限白/gray-50 底，见 §6） |
| `--color-gray-600` | `#4b5563` | 0.089 | 7.56 | 次级正文（`text-muted`，浅底小字保底档） |
| `--color-gray-700` | `#374151` | 0.052 | 10.31 | 正文深一档（原语档位保留） |
| `--color-gray-800` | `#1f2937` | 0.022 | 14.68 | 深标题灰（原语档位保留，hover 等场景） |
| `--color-gray-900` | `#111827` | 0.009 | 17.74 | 最深灰（博客作者名等旧别名指向） |

### 3.3 墨 / 正文 / 白 / 暖 / 成功 / 强调 / 警示（12 个）

| 令牌 | 值 | 白底对比 | 墨底对比 | 角色与限制 |
|---|---|---|---|---|
| `--color-ink` | `#020303` | 20.65 | — | **全站唯一的黑**：反白底、强标题、深色芯片、墨色阴影/遮罩基底 |
| `--color-ink-900` | `#0f172a` | 17.85 | — | 次级深标题（`text-heading`） |
| `--color-text-body` | `#333333` | 12.63 | — | 全站正文色（`text-body`） |
| `--color-white` | `#FFFFFF` | — | 20.65 | 卡片、浮层、深底文字 |
| `--color-cream-50` | `#f8f2e8` | 1.11 | 18.54 | 奶油暖底（`surface-warm`，唯一暖底） |
| `--color-cream-100` | `#f0e0c3` | 1.30 | 15.89 | 奶油描边（暖色体系预留配对档） |
| `--color-success` | `#047857` | **5.48** | 3.77 | **唯一成功绿**：只作「已认证 / 测试通过」实心徽标底（配白字 5.48:1） |
| `--color-accent-ember` | `#bf3918` | **5.51** | 3.75 | 统计卡暖色之一；另经 `--ishine-text-danger` 作表单错误文字（不新增红 hue） |
| `--color-accent-umber` | `#35292b` | 13.97 | — | 统计卡暖褐（统计卡四色专用） |
| `--color-warn-amber` | `#92400e` | 7.09 | 2.91 | 警示文字（压 `warn-amber-surface` 6.84:1）与警示粗强调条 |
| `--color-warn-amber-surface` | `#fffbeb` | 1.04 | 19.91 | 警示框底（`surface-caution`） |
| `--color-warn-amber-border` | `#fde68a` | 1.25 | 16.58 | 警示框细描边；兼作深底浅琥珀警示字（`text-caution-on-dark`） |

相对 v1 已移除的 5 个原语/值：`--color-black`（纯黑，并入墨色）、`--color-slate-500`（`#64748b` 蓝灰，并入 gray 系）、
`--color-slate-950`（`#020617` 蓝黑，并入墨色/ink-900）、`--color-bright-50`（`#e7eaf8`，0 使用）、
`--color-blue-400`（`#4a62d3` 宝蓝，原 veil-support 误用来源）。

### 3.4 `--rgb-*` 通道令牌与透明度规则

- 现有 `--rgb-*` 共 **24 对**：`brand-50…900`（10）、`gray-50…900`（10）、`ink`、`ink-900`、`white`、`cream-50`。
- 格式为空格分隔三整数（如 `--rgb-brand-500: 86 60 250`），**必须与对应 `--color-*` hex 逐通道相等**——
  源级守卫每次构建强制比对，漂移即构建失败。
- 组件需要透明度色时只允许两种写法：
  1. 直接用语义令牌（首选）：`var(--ishine-surface-glass)`、`var(--ishine-shadow-color-md)` 等；
  2. 一次性渐变停靠点等无专属语义的场景：`rgb(var(--rgb-*) / α)`（例如奶油 hero 渐变的 `rgb(var(--rgb-cream-50) / 0.92)`）。
  **禁止写数字 `rgba(2,3,3,.08)` / `rgb(15 23 42 / 0.1)` 字面量。**

### 3.5 氛围薄纱（veil）与深底辉光（glow）

| 令牌 | 值 | 对应原语 | 场景 |
|---|---|---|---|
| `--ishine-veil-brand` | `rgb(var(--rgb-brand-500) / 0.09)` | `brand-500` | 浅底薄纱（`.ishine-ambient-veil`） |
| `--ishine-veil-support` | `rgb(var(--rgb-brand-600) / 0.08)` | `brand-600` | 浅底薄纱（修正 v1 错标：v1 写的是 `rgba(74,98,211,.08)` 宝蓝却标称 brand-400） |
| `--ishine-veil-deep` | `rgb(var(--rgb-brand-700) / 0.08)` | `brand-700` | 浅底薄纱 |
| `--ishine-veil-strong` | `rgb(var(--rgb-brand-800) / 0.08)` | `brand-800` | 浅底薄纱（最深档） |
| `--ishine-glow-brand` | `rgb(var(--rgb-brand-500) / 0.32)` | `brand-500` | **深底 hero** 主光晕（`.ishine-ambient-veil-dark`） |
| `--ishine-glow-support` | `rgb(var(--rgb-brand-700) / 0.36)` | `brand-700` | **深底 hero** 辅光晕 |

**veil 与 glow 不可混用**：8–9% 的深紫 veil 叠在深色 hero 上几乎看不见；32–36% 的 glow 叠在浅底上又会变成浓重色块。

---

## 4. 语义角色（`--ishine-*` 全表）

### 4.1 表面 `surface`

| 令牌 | 指向 | 用途 |
|---|---|---|
| `--ishine-surface-page` | `gray-50` | 页面底 |
| `--ishine-surface-raised` | `white` | 卡片、浮层 |
| `--ishine-surface-sunken` | `gray-100` | 次级分区底 |
| `--ishine-surface-tint` | `brand-50` | 品牌淡紫底第 1 档 |
| `--ishine-surface-tint-deep` | `brand-100` | 品牌淡紫底第 2 档 |
| `--ishine-surface-tint-strong` | `brand-200` | 品牌淡紫底第 3 档 |
| `--ishine-surface-warm` | `cream-50` | 奶油暖底 |
| `--ishine-surface-brand` | `brand-500` | 品牌实底 / 主 CTA / 实心圆点 |
| `--ishine-surface-brand-hover` | `brand-600` | 品牌按钮 hover |
| `--ishine-surface-brand-active` | `brand-700` | 品牌 active / 品牌深渐变停靠点 |
| `--ishine-surface-brand-deep` | `brand-800` | 深品牌底（客户案例 hero 渐变终点等） |
| `--ishine-surface-brand-dark` | `brand-900` | 最深品牌紫底 |
| `--ishine-surface-inverse` | `ink` | 墨色胶囊 / 反白底 / 深横幅底（`bg-ishine-surface-inverse`） |
| `--ishine-surface-caution` | `warn-amber-surface` | 警示框底 |
| `--ishine-surface-success` | `success` | **仅认证/测试通过实心徽标底**（配白字 5.48:1） |
| `--ishine-surface-hover` | `ink / 0.04` | 浅底表格行、选项 hover 薄罩（可叠不同浅底） |
| `--ishine-surface-frosted` | `white / 0.85` | 吸顶毛玻璃、浮标胶囊底、卡片白渐变羽化（统一原 .72/.8/.85） |
| `--ishine-surface-glass` | `white / 0.1` | 深底玻璃卡填充（统一原 .08/.1） |
| `--ishine-surface-scrim` | `ink / 0.55` | 视频/媒体控件底（统一原 `17,24,39` 与 `2,3,3` 两套底） |
| `--ishine-surface-scrim-hover` | `ink / 0.75` | 媒体控件 hover 底 |
| `--ishine-surface-scrim-soft` | `ink / 0.15` | 导航下拉遮罩 / 轻量背景遮罩 |

### 4.2 文字 `text`

| 令牌 | 指向 | 用途与对比度要点 |
|---|---|---|
| `--ishine-text-strong` | `ink` | 最强标题（压白 20.65:1） |
| `--ishine-text-heading` | `ink-900` | 次级深标题（压白 17.85:1） |
| `--ishine-text-body` | `text-body #333333` | 正文（压页面底 12.09:1） |
| `--ishine-text-muted` | `gray-600` | 次级正文 / **浅底小字保底档**（压白 7.56、压 gray-100 6.87、压 brand-50 6.74） |
| `--ishine-text-subtle` | `gray-500` | 三级标签/时间戳（压白 4.78、压 gray-50 4.58；**禁压 gray-100 与 brand-50**） |
| `--ishine-text-brand` | `brand-500` | 链接、品牌强调字（压白 6.14、压 brand-50 5.47、压 brand-100 5.23） |
| `--ishine-text-brand-hover` | `brand-600` | 品牌字 / 链接 hover（压白 7.57） |
| `--ishine-text-on-dark` | `white` | 深底主文字 |
| `--ishine-text-on-dark-muted` | `gray-300` | 深底次级正文（压墨底 14.01:1） |
| `--ishine-text-on-dark-subtle` | `gray-400` | 深底三级文字（压墨底 8.13:1；禁用于浅底） |
| `--ishine-text-on-dark-accent` | `brand-300` | **深底**眉题 / kicker 品牌点缀（压墨底 12.01、压 ink-900 10.38；禁压 brand-500 实底） |
| `--ishine-text-on-brand-muted` | `brand-100` | **品牌实底**上的次级文字（压 brand-500 5.23、压 brand-600 6.45） |
| `--ishine-text-caution` | `warn-amber` | 警示标题与正文（压警示底 6.84、压白 7.09） |
| `--ishine-text-caution-on-dark` | `warn-amber-border` | 深底警示说明（浅琥珀，压墨底 16.58） |
| `--ishine-text-danger` | `accent-ember` | 表单/聊天错误提示文字（压白 5.51、压 brand-50 4.91） |

### 4.3 线条 `line`、焦点环 `focus-ring`

| 令牌 | 指向 | 用途 |
|---|---|---|
| `--ishine-line-default` | `gray-200` | 默认卡片/分隔描边（装饰线 1.24:1，不作唯一识别） |
| `--ishine-line-strong` | `gray-300` | 强一档描边 / 表格行分隔 |
| `--ishine-line-subtle` | `gray-100` | 极浅分隔 |
| `--ishine-line-muted` | `gray-400` | 中性强描边（历史名；**比 default 深**，白底 2.54:1，如吸顶报价组件边界） |
| `--ishine-line-brand` | `brand-500` | 品牌/选中/焦点输入框描边（唯一允许用于 focus border 的品牌色） |
| `--ishine-line-brand-soft` | `brand-300` | 品牌淡紫底上的品牌描边 |
| `--ishine-line-caution` | `warn-amber-border` | 警示框细描边 |
| `--ishine-line-caution-strong` | `warn-amber` | 警示框 4px 左侧强调条 / 粗强调描边 |
| `--ishine-line-on-dark` | `white / 0.15` | 深底玻璃卡、次级按钮弱描边（吸收原 .1/.15/.2） |
| `--ishine-line-on-dark-strong` | `white / 0.35` | 深底控件强一档描边（吸收原 .3/.5） |
| `--ishine-focus-ring` | `brand-500` | **浅底唯一 outline 品牌色** |
| `--ishine-focus-ring-on-dark` | `white` | 深底媒体控件 outline |

### 4.4 阴影色、组合渐变与统计卡强调

| 令牌 | 值（墨色 `--rgb-ink` 为基底） | 吸收的原 alpha |
|---|---|---|
| `--ishine-shadow-color-xs` | `ink / 0.06` | 原 .04 / .05 / .06 卡片轻阴影 |
| `--ishine-shadow-color-sm` | `ink / 0.1` | 原 .08 / .1 下拉/浮层阴影 |
| `--ishine-shadow-color-md` | `ink / 0.15` | 原 .12 / .14 / .15 / .16 卡片与产品 drop-shadow |
| `--ishine-shadow-color-lg` | `ink / 0.2` | 原 .18 / .22 / .24 悬浮阴影 |
| `--ishine-shadow-color-xl` | `ink / 0.28` | 原 .28 / .3 大浮层阴影 |
| `--ishine-shadow-brand-glow` | `brand-500 / 0.22` | 品牌聚焦光圈（独立于中性阴影） |
| `--ishine-gradient-work-scrim` | `linear-gradient(0deg, ink/0.45 0%, ink/0 60%)` | 作品卡 hover 遮罩（替代原粉/蓝/紫/棕四色滤镜） |

阴影色令牌的职责是**只给颜色**，几何偏移与模糊半径仍由各组件 `box-shadow` / `filter: drop-shadow()` 自己写：
`box-shadow: 0 10px 28px var(--ishine-shadow-color-xs);`。原本混在阴影里的 `rgba(15,23,42,…)`（蓝黑）与
`rgba(0,0,0,…)`（纯黑）已全部收敛到墨色基底，视觉色温一致。

`--ishine-accent-ember` / `--ishine-accent-umber` 保留给统计卡暖色强调（统计卡其余两色为墨色 `--ishine-surface-inverse` 与深品牌档）。

### 4.5 第 3 层旧别名清单（仅为兼容保留；新代码禁止使用）

| 旧别名 | 现在指向 | 旧别名 | 现在指向 |
|---|---|---|---|
| `--color-primary` | `--ishine-surface-brand` | `--primary-color` | `--ishine-surface-brand` |
| `--color-primary-100` | `--ishine-line-brand-soft` | `--primary-color-hover` | `--ishine-surface-brand-hover` |
| `--color-primary-50` | `--ishine-surface-tint-deep` | `--text-color` | `--ishine-text-body` |
| `--border-color` | `--ishine-line-default` | `--lighter-text-color` | `--ishine-text-muted` |
| `--section-bg` | `--ishine-surface-page` | `--divider-color` | `--ishine-line-default` |
| `--blog-author-name-color` | `gray-900` | `--blog-author-body-color` | `gray-700` |
| `--blog-author-role-text-color` | `--ishine-text-subtle` | `--blog-author-role-bg-color` | `--ishine-surface-sunken` |
| `--blog-share-bg-color` | `--ishine-surface-sunken` | `--blog-share-icon-color` | `--ishine-text-muted` |
| `--blog-nav-link-color` | `--ishine-text-subtle` | `--blog-all-articles-text-color` | `gray-700` |
| `--blog-all-articles-border-color` | `--ishine-line-default` | `--blog-nav-hover-color` | `--ishine-text-heading` |

### 4.6 配对 `--rgb-*` 通道全清单（24 对，守卫逐对校验）

`--rgb-brand-50`、`--rgb-brand-100`、`--rgb-brand-200`、`--rgb-brand-300`、`--rgb-brand-400`、`--rgb-brand-500`、
`--rgb-brand-600`、`--rgb-brand-700`、`--rgb-brand-800`、`--rgb-brand-900`；
`--rgb-gray-50`、`--rgb-gray-100`、`--rgb-gray-200`、`--rgb-gray-300`、`--rgb-gray-400`、`--rgb-gray-500`、
`--rgb-gray-600`、`--rgb-gray-700`、`--rgb-gray-800`、`--rgb-gray-900`；
`--rgb-ink`、`--rgb-ink-900`、`--rgb-white`、`--rgb-cream-50`。

---

## 5. 对比度下限（条款，不是建议）

| 场景 | 下限 | 本站参考做法 |
|---|---|---|
| 正文 / 小字（< 24px，或 < 18.66px 粗体） | **≥ 4.5:1** | 浅底小字默认用 `text-muted`（gray-600）最稳 |
| 大字（≥ 24px，或 ≥ 18.66px 粗体） | **≥ 3:1** | 渐变文字需保证**每一个停靠点**都过 3:1（浅底标题渐变统一 `brand-600 → brand-800`） |
| 承担功能识别作用的描边（输入框边界、按钮边界、可交互控件） | **≥ 3:1** | 输入框默认 `line-default` 若作唯一识别边界不够，需配合标签/底色或 `line-muted`/焦点 `line-brand` |
| 纯装饰性分隔线、卡片边框 | 不设下限 | `gray-200`（1.24:1）可作装饰线，**不得**作唯一可交互识别 |
| 焦点环 | **≥ 3:1** 且与相邻两种表面都成立 | 浅底用 `focus-ring`（brand-500），深底媒体控件用 `focus-ring-on-dark` |

---

## 6. 禁用组合与禁用模式（守卫 + 评审共同执行）

### 6.1 对比度禁用组合

- `gray-500`（`text-subtle`）不许压在 `gray-100`（4.35:1）或品牌淡紫底 `brand-50`（4.26:1）上 → 用 `text-muted`（6.87 / 6.74:1）。
- `gray-400` 不许作浅底文字（白底 2.54:1）；`text-on-dark-subtle` 只能放深底。
- `text-on-dark-accent`（brand-300）**只能放深底**：压品牌实底 `brand-500` 只有 3.57:1，不能放。
  品牌实底上要浅字请用 `text-on-brand-muted`（5.23:1 起）或 `text-on-dark`（白）。
- `bg-sky-600` 白字（4.09:1）、`bg-emerald-500` 白字（2.53:1）、`bg-emerald-600` 白字（3.76:1）这类默认色板按钮/徽标已根除，不得回潮。
- `gray-400`（2.54:1）不得作输入框/按钮唯一的功能性边界识别。

### 6.2 色板与类名禁用（有守卫硬拦截）

- **组件非 SVG 处禁止任何 hex 字面量**（即使 `hex` 恰好在色板里也不行 —— 必须写令牌，否则改色时漏改）。
- **SVG 表现属性（`fill=""` / `stroke=""` / `stop-color` / `flood-color`）**：保留字面量（浏览器不支持表现属性里的 `var()`），
  但**必须是色板原语值**（3 位或 6 位 hex）；要半透明填充时改用 `style="fill: rgb(var(--rgb-brand-500) / 0.2)"` 这种 CSS 声明。
- **数字 `rgb()` / `rgba()` / `hsl()` / `hsla()` 字面量**在 `tokens.css` 以外一律禁止。
- **Tailwind 默认彩色族与 `slate`**：`sky` `violet` `purple` `fuchsia` `pink` `rose` `indigo` `blue` `cyan`
  `emerald` `green` `red` `amber` `yellow` `orange` `lime` `teal` `slate` 类名禁止出现在源码（配置已删 + 守卫拦截）。
- **`ishine-*` 斜杠类**（如 `bg-ishine-surface-brand/20`）禁止（Tailwind 会静默丢类）。
- **已删除的 `brand` 子别名**（`brand-blue-*` / `brand-primary*` / `brand-bright-*` / `brand-cream-*`）禁止。
- **纯黑 `#000000`** 不再作为独立色值存在（`--color-black` 已删；Tailwind `black` 类映射墨色通道）。

### 6.3 角色纪律（审美与语义边界）

- **链接与主 CTA 只有一套品牌紫**（`surface-brand` / `text-brand`），天蓝/翠绿/粉红不得再作按钮底或链接色。
- **琥珀（caution）**只用于警示提示框与警示说明（含深底警示说明字），不作普通按钮或链接色。
- **成功绿（`--ishine-surface-success`）**只用于「已认证 / 测试通过」实心徽标底（配白字），不作装饰圆点、卡片彩虹背景或 CTA。
  当前落地位置：产品 `clearedBadge`、包装跌落测试通过徽标（共两类语义徽章）。
- **统计卡四色**（暖褐 / 墨 / 琥珀红 ember / 深紫）只用于统计卡（ember 另以 `text-danger` 角色承担错误文字，二者不混用于按钮）。
- **`--ishine-line-brand` 之外的 outline** 不用品牌色；深底媒体控件 outline 用 `focus-ring-on-dark`。
- **客户案例、服务卡片的色调差异用「品牌族内深浅梯度」，不用「彩虹色相差异」**。

---

## 7. 迁移映射（旧写法 → 新写法）

### 7.1 v2 重点迁移

| 旧写法（1.0 后仍残留） | 新写法 | 理由 |
|---|---|---|
| `text-sky-700` / `text-violet-700`（global.css `!important` 刷紫） | `text-ishine-text-brand`（语义类，删 `!important`） | 类名与渲染一致；白底 6.14:1 |
| `hover:text-violet-700` / `hover:text-sky-700` | `hover:text-ishine-text-brand-hover`（brand-600） | 恢复「链接 hover 深一档」的明确反馈（7.57:1） |
| `bg-sky-600` / `bg-violet-600` / `bg-purple-600` CTA 按钮 | `bg-ishine-surface-brand` + `hover:bg-ishine-surface-brand-hover` | 白字对比 4.09:1（不达 AA）→ 6.14:1 / 7.57:1 |
| `bg-sky-600` 横幅 + `text-sky-100` | `bg-ishine-surface-brand` + `text-ishine-text-on-brand-muted` | 实测 3.56:1（不达 AA）→ 5.23:1 |
| `text-sky-300` / `text-violet-200` 深底 kicker | `text-ishine-text-on-dark-accent`（brand-300） | 冰蓝→品牌浅紫，深底 ≥10.38:1 |
| `bg-violet-100` 数字方块 + `text-sky-700` | `bg-ishine-surface-tint-deep` + `text-ishine-text-brand` | brand-500 压 brand-100 为 5.23:1（AA） |
| 浅紫卡片细描边 `border-violet-100/200` / `border-sky-100` | `border-brand-200`（与原 `surface-tint-strong` 同档） | 保留淡紫细边但收敛到品牌 200 单一档 |
| `bg-emerald-700` 认证徽标、`bg-emerald-500` 通过徽标（带白字） | `bg-ishine-surface-success` | 统一 `#047857` 白字 5.48:1（修掉 2.53:1 徽标） |
| `text-emerald-600` 指标/工期数字（装饰主题色） | `text-ishine-text-brand` | 3.76:1（小字不达 AA）→ 6.14:1，且去彩虹化 |
| 装饰性绿色/紫色/天蓝 8px 圆点（`bg-emerald-500`、`bg-purple-400` 等） | `bg-ishine-surface-brand` | 列表圆点统一品牌主色 |
| 服务卡图标块彩虹渐变（`from-purple-500 to-pink-500` 等三组） | `brand-500→brand-700`、`brand-600→brand-800`、`brand-700→brand-900` 三组品牌色调梯度 | 相邻卡片仍有明暗差异，但只有一个品牌色族 |
| 浅底标题渐变字（`from-violet-600 to-sky-600` 等） | `from-ishine-surface-brand` 或 `brand-600` 到 `brand-700`/`brand-800`（`from-brand-100 to-brand-300` 用于深底 hero） | 渐变停靠点全部 ≥6.14:1（浅底）或 ≥10:1（深底），无低对比粉紫字 |
| 案例 hero `from-slate-950 via-ink-900 to-violet-950` | `from-ishine-surface-inverse via-ink-900 to-ishine-surface-brand-dark` | 墨色 → ink-900 → 品牌 900 深紫（替代 `#000`/`#2e1065`） |
| 客户案例 `theme` 四色对象（rose/purple/blue/violet 混搭） | 统一 `heroGradient: from-ishine-surface-brand-hover to-ishine-surface-brand-deep`，`accentBg`/`accentText`/`softBg` 全用品牌语义 | 修掉 ku2「紫 hero 蓝按钮」、玫瑰 `rose-600` 压 `rose-50` 4.28:1；副文案 `text-on-brand-muted` 6.45:1 起 |
| 作品卡 24 处粉/蓝/紫/棕内联 hover 渐变（6 页） | 删除内联 style，CSS 统一 `background: var(--ishine-gradient-work-scrim)` | 文字本就在实心墨胶囊上；去掉给产品外壳照片染色的滤镜 |
| 11 处天蓝/亮紫/薰衣草任意值径向渐变 div | 浅底 `class="… ishine-ambient-veil"`、深底 `… ishine-ambient-veil-dark`（定义于 `global.css`） | 光斑收进品牌紫族，深底辉光保留可见度；减少内联 HTML 体积 |
| 阴影 `rgba(0,0,0,…)` / `rgba(15,23,42,…)` / `rgba(16,24,40,…)` | `var(--ishine-shadow-color-xs…xl)` | 4 种黑底归一为墨色 5 档 |
| 玻璃白 `rgba(255,255,255,.08/.1/.15/.2/.3/.5)` | `surface-glass` / `line-on-dark` / `line-on-dark-strong` | 玻璃表面与描边角色化 |
| `bg-black/40` 等 Tailwind 黑色 scrim | 不变（类名保留，Tailwind `black` 已映射墨色 `--rgb-ink`） | 视觉不变，色值由纯黑转墨色（D8 单黑） |
| `return-policy` / `privacy-policy` 浅色页 `<Breadcrumb variant="dark">` | `variant="light"` | 原桌面面包屑白字压 `#f9fafb` 仅 **1.02:1**（隐形文字） |
| `ArticleToc` 数字胶囊 `.art-toc__no`（gray-500 压 brand-50） | `color: var(--ishine-text-brand)` | 4.26:1 → **5.47:1**，品牌紫字配品牌淡紫底 |
| `careers` 主按钮墨字压品牌紫（3.36:1） | `.careers-page .careers-apply-cta` 提高选择器特异性，让既有 `text-on-dark` 白字生效 | 原被 `.careers-page a{color:inherit}`（0,1,1）覆盖；修后 6.14:1 |
| `packaging-logistics` 图注 `text-neutral-500` 压 gray-100 | `text-ishine-text-muted` | 4.34:1 → **6.87:1**（修掉规范 §6 禁配的漏网实例） |
| `ipl-for-brands` / `blog` 浅底 `text-neutral-400` 小字 | `text-ishine-text-muted` | 2.42–2.53:1 → ≥6.87:1 |
| `.nav-sky-overlay` 奶灰 `rgba(156,163,175,.3)` | `var(--ishine-surface-scrim-soft)`（墨 0.15） | 原值压白仅降约 6% 明度且发奶灰，改为干净柔和聚焦遮罩 |
| `var(--color-white)` 等原语直引（色值相等处） | `color` 属性 → `text-on-dark`；`background` → `surface-raised` 等 | D31 零像素语义化：以后改 `--ishine-*` 能真正改到组件 |

### 7.2 v1 迁移映射保留原则

v1 的映射（薰衣草灰阶→`brand-50/100/200` 与 `gray` 阶、天蓝链接 `#0369a1` 等→`text-brand`、白字压 `#aeaeae`
2.22:1→墨色芯片 `surface-inverse` 20.65:1、`--blog-nav-link-color` gray-400→gray-500 等）继续有效，
已被收编进上方语义表；1.0 时标记的 4 处对比度不达标配对继续保持达标，并由 v2 扩大范围后的 axe 实测覆盖。

---

## 8. 治理与构建守卫链

### 改色值

只改 `astro/src/styles/tokens.css` 第 1 层原语（若同步改 hex，记得把配对 `--rgb-*` 通道改成同一组三整数——
守卫会替你核对是否一致，漏改直接构建失败）。

### 新增颜色

1. 先判断是不是**新角色**而不是新色值：能用现有 `--ishine-*` 角色就别加令牌。
2. 新色值加进原语层 `--color-*`（若会被透明度/Tailwind 斜杠引用，同步加 `--rgb-*`）。
3. 在本文件 §3 补一行（hex、相对亮度、白底/墨底对比、角色），有语义的加进 §4。
4. 按 §5 计算它与相邻表面的对比度，低于下限不许用；计算时用工具实算，不估算。

### 四道防线（全部已接入构建链或 `npm` 脚本）

| 守卫 | 位置 | 拦截内容 |
|---|---|---|
| `scripts/check-theme-tokens.mjs` | `npm run build` 第 1 条命令（<2s 失败） | R1 非 SVG hex 为 0；R2 SVG 属性 hex 必须 ∈ 色板；R3 数字 rgb/rgba/hsl 为 0；R4 默认 Tailwind 色族类；R5 已删 brand 别名类；R6 `ishine-*` 斜杠类；R7 颜色 `var()` 死引用；R8 tailwind 配置 hex（另校验全部 `--rgb` 通道与 hex 一致） |
| `scripts/check-built-colors.mjs` | `astro build` 后立即跑（扫外部 CSS <2s） | 产物 `.css` 里所有 hex 必须属于色板原语（唯一例外：`#0000` / `#00000000` 为 alpha=00 全透明占位，等价 `transparent`；alpha 非 0 的 4/8 位 hex 仍拦截） |
| `scripts/check-page-tokens.mjs` | `flatten-html.mjs` 之后 | 从 `src/pages` 自动发现无 `<BaseLayout` 的页面（当前 7 个，`MIN_EXPECTED=7` 防空转），核对产物 `.html` 内联了令牌块（含语义标记与版心令牌） |
| `scripts/selftest-theme-tokens.mjs`（`npm run selftest:theme-guards`） | 按需/CI 运行，不进每次构建 | 在系统临时目录构造 20 个正反样本：验证合法写法放行、每种违规写法都确实 exit 1；不碰真实源码 |

本轮终验构建实测（完整 `npm run build`）：`✅ all checks passed`，HTML 页数 **4,693**（与基线一致），产物 CSS `astroAssetSize` **803.9 KB**（基线 809.4 KB，去重任意值渐变后反而更小），最大 CSS chunk **58.4 KB**（+2.1%，远低于预算），标题超标 0/0、描述超标 1/1 未变差。20 个守卫正反自测全过。前后截图逐页比对页面高度像素完全一致（零布局位移）。

本文件与代码的一致性由任务验收脚本交叉核对：`tokens.css` 中每个 `--color-*` hex 原语与 `--ishine-*` 语义令牌都在本文出现，无孤儿令牌（本轮核对结果：0 缺失）。

---

## 9. 已知边界与后续可选方向（诚实清单）

1. **7 个独立页仍自包含结构**：首页、`marketplace`、`meet-the-team` 与 4 个 `services/*` 仍绕过 `BaseLayout`、
   各自内联同一份 `tokensCss`。本轮已统一其色彩与令牌内联、并让守卫自动盯名单，但 chrome 标记复制问题按
   `docs/ui-consistency-2026-12-14.md` §6 留作独立一轮（需逐页截图对比 DOM 重构）。
2. **Tailwind 内建 `shadow-sm/md/lg` 工具类**：仍带 Tailwind 默认的 `rgb(0 0 0 / α)` 纯黑低透明度（阴影几何未改，
   避免全站卡片高度/阴影观感回归）。它与墨色 `--ishine-shadow-color-*` 在 alpha 下肉眼看不出差别；若未来要 100% 统一
   阴影色温，可只覆盖 `boxShadow` 的颜色部分而不动几何偏移/模糊半径。
3. **少量原语档位直引仍允许**：组件 CSS 中原语直引已从约千处降到 **158 处**（不含 `tokens.css` 自身），
   主要是 `gray-700` 正文深一档（57 处，无同 hex 语义档）、渐变/边框里的墨色与白、以及独立页本地 `--blue-50`
   等旧局部变量引用的 3 个第 3 层兼容别名。它们全部在色板/旧别名白名单内受守卫保护；新代码仍应优先 `--ishine-*`。
4. **`brand-200`（`#e8e7ef` 偏灰紫）与 `brand-400`（`#a1ace3` 偏蓝紫）的色度/色相曲线不完全平滑**：
   它们来自参考色板与旧灰阶合并。按 A1 本轮不重调原语 hue/hex。若未来业主要求「品牌色阶严格同色相单调彩度」，
   可作为一次有明确视觉变更确认的调色专项处理（改 `tokens.css` 原语一处即可全局生效——这正是三层架构的价值）。
5. **`neutral` 是 `gray` 的兼容别名**：新代码建议写 `gray` 或语义 `ishine`，不必专门发起千处级机械改名。
