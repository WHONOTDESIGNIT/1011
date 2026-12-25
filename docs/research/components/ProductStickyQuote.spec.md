# ProductStickyQuote（商品详情页询价卡）— 组件规格

> 这是本仓库的「模式卡」之一：agent 读这一张就能复用这个交互，不必逆向线上代码。
> 同目录另有 `Header.spec.md` / `Hero.spec.md` / `UspAccordion.spec.md`。

## Overview

- **Target file:** `astro/src/components/ProductStickyQuote.astro`
- **Used by:** `astro/src/pages/products/[slug].astro`（全部 17 个机型 × 22 语种）
- **Purpose:** 产品页右列从上到下是「产品名 → 价格与付款（含收款方案）→ Technical Specifications（最长 26 行）」。
  询价入口在最上面，滚过长规格表就找不到了。本组件在右列顶部放一张紧凑询价卡，滚过它之后吸顶。
- **Interaction model:** Scroll-driven（滚动位置驱动）。本组件是 B2B 工厂站，没有购物车，
  所以卡片里是「询价」与「WhatsApp」，不是加购。

## 为什么不用 `position: sticky`（实测结论，不是偏好）

`astro/src/layouts/BaseLayout.astro` 给 `html` / `body` 设了 `overflow-x: hidden`。
浏览器据此把 `body` 变成滚动容器，`position: sticky` 的吸附参照物就成了 `body` 而不是视口，
卡片会跟着页面一起滚走。

实测（最小复现页 + Playwright，`scrollY=400`）：卡片 `top = -316`，**完全没有吸住**。

所以这里用 JS 把**同一个元素**在「流内」与 `position: fixed` 之间切换。

| 项 | 做法 |
| --- | --- |
| 触发 | 卡片所在 anchor 的 `top < 84px`（吸顶线）且所在栏（`data-pq-column`）底部仍在吸顶线以下 |
| 吸附偏移 | `top: 84px` = 固定头部 70px + 14px 间隙（trust bar 收起后头部停在 `top:0`，见 SiteHeader 的 `site-header-top-hidden`） |
| 容器 | `position: fixed; left: var(--pq-left); width: var(--pq-width); z-index: 60`（头部 110 / trust bar 100 / cookie 横幅 9999，都在其下或互不重叠） |
| 占位 | 卡片变 fixed 后由外层 anchor 用 `--pq-height` 顶住高度 → 栏内不塌陷，**无布局跳动** |
| 动效 | `pq-in` 220ms ease-out（`translateY(-10px) → 0` + 淡入）；`prefers-reduced-motion: reduce` 时关闭 |
| 边界 | 栏滚完（`column.bottom <= 吸顶线 + 卡高 + 16px`）立即还原，不会飘到别的区块 |
| 窄屏 | 视口高 < 620px 不吸顶（避免把正文挤没） |
| 打印 | `@media print` 还原成 static |

## DOM 契约

```
<div class="pq-anchor" data-pq-anchor>        <!-- 占位：流内高度 = 卡片高度 -->
  <aside class="pq" data-pq-card role="region" aria-labelledby="pq-name-<slug>">
    <p id="pq-name-<slug>">{产品名}</p>
    <a class="pq-cta" href="/<locale>/contact">Get Quote</a>
    <a class="pq-wa" href="https://wa.me/8615012891148?text=…" aria-label="WhatsApp">…</a>
  </aside>
</div>
```

- 卡片必须是 `data-pq-card`，其祖先里必须有一个 `data-pq-column`（右列）与一个 `data-pq-anchor`。
- **同一个 DOM 元素在两种状态间切换，不渲染副本** → 焦点顺序、读屏顺序、SEO 都不变，
  也不会出现「看不见的副本还能被 Tab 到」（ILUX 那版用克隆 + `aria-hidden`，这里刻意不这么做）。

## 无障碍

- 区域用 `role="region"` + `aria-labelledby` 指向产品名（不新增要翻译的文案）。
- 两个动作都是真 `<a>`：询价跳站内 `/contact`（带语言前缀），WhatsApp 开新标签（`rel="noopener"`）。
- WhatsApp 图标 `aria-hidden`，链接有 `aria-label`（窄屏隐藏文字后 accessible name 不丢）。
- 对比度：CTA 白字压 `--color-primary`(#563cfa) = 6.1:1，WhatsApp 按钮 `--color-gray-700` 压白底 ≥ 7:1。
- 焦点可见：两个按钮都有 `:focus-visible` 外框（2px + 2px offset）。

## i18n 契约（22 语种）

| 键 | 来源 | 说明 |
| --- | --- | --- |
| `common.getQuote` | 既有键 | 22 份语言包都有，**零新增翻译** |
| `common.whatsapp` | 本次新增 | 品牌名，22 份语言包统一写 `"WhatsApp"`（22 个文件各 +1 行） |

产品名复用 `productDetail.<slug>.name`，本身已是本地化文案。
没有新增任何需要翻译的句子 —— 这是刻意的：每加一句文案就是 21 语种同轮落地的一次成本。

## 踩过的坑

1. **`position: sticky` 在本站不生效**（见上）。任何想在本站做吸顶/吸底的人都会踩这一脚。
2. **`body { overflow-x: hidden }` 还会让 `position: fixed` 在部分内核里以 body 为包含块**，
   所以卡片所在链条上不能出现 `transform` / `filter` / `will-change`（`site-header` 有 `transform`，
   但它不是卡片的祖先，没问题）。
3. **吸顶偏移要看 trust bar**：滚到页面顶部时头部停在 `top:66px`（占 66–136px），
   一旦滚动就收起、头部回到 `top:0`（占 0–70px）。吸顶线必须按后者算（84px），否则会压在导航下面。
4. **右下角已有固定元素**：`#back-to-top`（`bottom:60px`）与 `StickyContact`（`right:16px;` `top:56.6vh`）。
   本组件吸在顶部，不与它们重叠；不要把它改成吸底条，除非同时处理这两个。

## 规范参考

- WCAG 2.2 SC 4.1.3（Status Messages）— 吸顶是纯视觉位移，不产生状态消息，不夺焦点。
- WCAG 2.2 SC 2.4.11 / 2.4.13（Focus Not Obscured）— 吸顶不遮挡任何可聚焦元素。
- ARIA APG — 本组件无对话框、无焦点陷阱。
- MDN `position` — `fixed` 的包含块规则（transform / filter / will-change 会改变它）。
