# UI 一致性与可访问性：令牌缺失的静默退化（2026-12-14）

> 这份文件记录一次**构建全绿、但页面已经坏掉**的退化：6 个独立页面的设计令牌从未生效。
> 证据都是可复算的实测值；修法与验证在同一提交里（`fix/ui-tokens-a11y-20261214`）。
>
> 相关：`astro/src/styles/tokens.css`（令牌单一事实源）、
> `astro/scripts/check-page-tokens.mjs`（防复发守卫）、`docs/PERF-DECISIONS.md`（性能侧的口径）。

---

## 1. 症状

生产站（`iplmanufacturer.com`）移动端 390×844 跑 axe，7 个页面合计 **27 个
color-contrast 节点 + 2 个 scrollable-region-focusable 节点**：

| 页面 | 违规 | 实测 |
|---|---|---|
| `/meet-the-team` | 6 | `.stat-number` fg `#000` / bg `#35292b` = **1.01:1**；`.stat-label` 3.45:1；`.stat-card-cta` 4.04:1；`.footer-contact-text` 2.07:1 |
| `/services/build-a-new-ipl` | 6 | 同上 |
| `/services/find-a-technology-partner` | 6 | 同上 |
| `/services/maintain-or-fix-ipl-project` | 6 | 同上 |
| `/services/private-label` | 1 | `.footer-contact-text` 2.07:1 |
| `/` | 1 | `.results__note` 4.29:1（12px 灰字压在奶油底 `#f8f2e8`） |
| `/products/helix` | 3 | `.results__note` 4.29:1；两张 720px 运费表的滚动容器不可聚焦 |

`1.01:1` 不是"对比度偏低"，是**看不见** —— "FDA · CE · ISO" 那张深色统计卡上的字
与底色几乎同色。这不是设计选择，而是样式没生效。

## 2. 根因：令牌只在 global.css 里，这 6 个页面不加载它

全站色彩令牌（`--color-white`、`--color-ink`、`--color-primary`、
`--max-w-page`…）只有一处定义：`astro/src/styles/global.css` 的 `:root`。
而 `index.astro`、`meet-the-team.astro` 和 4 个 `services/*.astro` 绕过 `BaseLayout`，
自己写 `<html>` / `<head>`，**不加载 global.css**。

这些页面的样式里却有：

| 页面 | 引用未定义令牌的 var() |
|---|---|
| index.astro | 0（首页自己镜像了一份令牌，见它原来的 `:root` 注释） |
| meet-the-team | 13 个令牌 / 127 处引用 |
| build-a-new-ipl | 13 / 114 |
| find-a-technology-partner | 13 / 120 |
| maintain-or-fix-ipl-project | 13 / 120 |
| private-label | 13 / 115 |

浏览器对 `var(--undefined)` 的处理是**把整条声明丢掉**（不是报错、不是回退到
fallback —— 只有写了 `var(--x, fallback)` 才有 fallback，而这些声明大多没写）。
于是：`.stat-number{color:var(--color-white)}` 失效，颜色继承 body 的黑；
`.site-footer{background:var(--black)}` 失效，深色页脚变透明；
`width:calc(100% - 48px); max-width:var(--max-w-page)` 失效，版心宽度退回 initial。

**为什么长期没被发现**：构建守卫只看标题长度、链接、JSON-LD、字数这类可枚举的东西；
axe 全站扫描不在构建链里；肉眼在桌面端看一眼首页也不会发现。只有把这 5 个页面
逐页跑 axe 并看截图才会暴露。

## 3. 修法

1. **令牌抽成单一事实源** `astro/src/styles/tokens.css`，`global.css` 删掉 `:root` 复制块
   （否则两边必然漂移）。
2. `BaseLayout` 与这 6 个页面各自 `<style is:inline set:html={tokensCss} />` 内联同一份。
   BaseLayout 内联还顺手修掉一个隐患：global.css 是 `media="print"` 延迟加载的，
   在它到达之前所有 `var(--color-*)` 都是空的。
3. 三处与令牌无关、纯色值不达标的文字，直接改到达标：
   - `.results__note` 4.29 → gray-600（**7.0:1**）
   - `.stat-label` / `.stat-card-cta` 的 70%/80% 白压在品牌红 `#bf3918` 上 3.45/4.04 → 纯白（**5.5:1**）
   - 6 处 13px 描述文字 `#6b7280` 压在 `#f3f4f6` 上 4.39 → gray-600（**6.8:1**）
4. 产品页两个横向滚动表格：`tabindex="0"` + `role="region"` + `aria-label`
   （复用已有 `servicesPage.ddpShipping.heading` / `airShipping.heading` 翻译键，
   22 语种无需新文案）+ 可见焦点环。

## 4. 这份改动会改变可见外观（预期，不是回归）

- 5 个页面的**页脚变深色**（`--black` = `#020303`），与首页一致；此前是白底 + 白字，
  只是靠令牌失效"碰巧"渲染成黑字才看得见。
- 团队页与 4 个服务页的**统计数字恢复白色**，深色横幅区域（Our Work、Manufacturing
  Capabilities）恢复深色底。
- 按钮、边框、版心宽度按设计令牌渲染，与首页同一套。

## 5. 验证

```
npm run build  →  ✅ all checks passed（4467 页；meta 棘轮 2835/2865 未变差）
构建产物 + axe  →  mobile 390×844 + desktop 1440×900 × 7 页 = 14 组
                   修复前：14 处 WCAG A/AA 违规
                   修复后：0 处
```
计算样式抽查：`.stat-number` = `rgb(255,255,255)`，`.site-footer` 底色 =
`rgb(2,3,3)`，运费表容器 `tabindex=0` / `role=region` / `aria-label="DDP Shipping Rates"`。

## 5.1 后续（2026-12-27，色彩主题改版时发现）

同类退化还有**一处漏网**：`pages/marketplace.astro`。

- 它绕过 BaseLayout，**且从未内联过令牌块**——`import tokensCss` 与
  `<style is:inline set:html={tokensCss} />` 都不存在。
- 后果：页面上 33 处 `var(--color-*)` / `var(--ishine-*)` 引用全是死引用，浏览器
  把整条声明丢掉，退回 initial 值。页脚 `.footer-contact-text` 因此是
  `#b4b4b4` 浅灰字压在**白底**上（不是深色底）——实测对比度 **2.08:1**，等于看不见。
- 为什么没被发现：`check-page-tokens.mjs` 的 `PAGES` 名单里没有这一页。
  当年（2026-12-14）修的时候只把当时存在的 6 个独立页加了进去；`marketplace`
  是后来新建的页面，新建时没同步维护那份名单。

**修法**（本轮色彩主题改版一并做掉）：

1. `marketplace.astro` 补 `import tokensCss` 与 `<style is:inline set:html={tokensCss} />`。
2. `check-page-tokens.mjs` 的 `PAGES` 名单补 `marketplace.html`，
   从此新增独立页漏内联会直接构建失败。
3. 验证：axe 扫 `/marketplace`，改版前 1 处 `color-contrast`，改版后 0 处。

**教训**：`check-page-tokens.mjs` 那句注释「新增同类页面时把产物路径加到这里」
不是提醒，是**硬要求**。名单是这类静默退化的唯一防线。

---

## 6. 仍未做（按价值排序，各有前置条件）

1. ~~导航 About 菜单漂移~~ **已修**（同分支后续提交）
   - 原状：首页**桌面**下拉 4 项（About / Team / Clients / Careers），首页**移动**子菜单与
     5 个服务页桌面下拉 7 项（多 Brand Story / Company Profile / Manufacturing Capabilities /
     Quality Control），团队页又是另一套 `teamPage.*` 键。
   - 现在 6 个页面的 About 下拉统一为同一组 8 条链接（7 条 about 体系 + Careers），
     构建产物逐页比对：`distinct About-menu link sets: 1`。
   - `scripts/meganav-baseline.json` 已按有意改动重记；`check-meganav-drift` 通过。
   - 顺带的内部链接收益：`/about/brand-story`、`/about/company-profile`、
     `/about/manufacturing-capabilities`、`/about/quality-control` 现在从首页导航直接可达
     （此前首页只在页脚/正文各有一条）；`/careers` 也不再只靠首页一处入口。
2. **6 份 chrome 样式副本**（`index` / `meet-the-team` / 4 个 services）
   - 实测结论与传闻不同：**chrome 部分（trust-bar + site-header + mega）约 11KB/页，
     不是 50KB**；剩下 38KB 是各页自己的 hero / section 样式，本来就不该共享。
   - 真正的大头是**头部标记**：约 22–28KB/页 × 6 份，且已经漂移（见上一条）。
     抽组件会动 6 个 140KB 文件的 DOM 结构，风险在视觉，不在代码量；
     建议单独一轮，用截图逐页对比。
3. **`region` 最佳实践违规**（不是 AA）：首页一轮带 `best-practice` 标签的 axe 报了 33 个
   节点不在 landmark 内（这些独立页面没有 `<main>`）。加 `<main>` 前要先确认没有
   `body > section` 这类选择器依赖。
4. **private-label 没有统计卡**，其余 4 页有 —— 如果这是有意的，忽略；否则是同源页面的组缺失。
