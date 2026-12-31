# 任务状态 · 移动端「Select your country / language」文案行

> **分支**：`feat/country-language-picker`　**工作树**：仓库外机器目录（本机）
> **开始**：2026-12-30　**状态文件**：本文件
> **关联宪法**：`.context/principles.md` §1（决策留痕）/ §3（实证）　**相关 PR**：#194

## Goal

在移动端导航展开的竖状布局里，把「Get in touch」CTA 与语言选择栏之间补上一句
「Select your country / language」文案，让访客一眼知道本站按国家/语言提供内容，
并且知道正下方那栏就是切换入口。**PC 端不改。**

## Expected behavior

- 移动端抽屉自上而下：导航项 → Get in touch（CTA）→ **Select your country / language**（文案行）→ 语言选择栏（旗与样式原样）。
- 文案随当前语言本地化（德语站 "Land / Sprache auswählen"、日语站「国 / 言語を選択」等）。
- 桌面端外观零变化。

## Scope

| 范围 | 文件 |
|---|---|
| 新增 | `astro/src/components/CountryHint.astro`（一行文案） |
| 新增 | `astro/src/lib/current-locale.ts`（共享语种推导 helper） |
| 修改 | `astro/src/components/SiteHeader.astro`（抽屉内插入 + 语种判定改用 helper） |
| 修改 | `astro/src/pages/index.astro`（首页抽屉内插入） |
| 修改 | `astro/src/components/LanguageSwitcher.astro`（内联链条 → helper） |
| 修改 | `astro/messages/*.json` × 23（新增 `countryPicker.selectCountry`） |
| 不动 | 语言选择栏本体（旗、样式、面板全部保留） |

## Constraints

- 业主**无付费意愿**、本轮零外部依赖；不新增图片资源、不新增人工翻译。
- 提交内禁盘符绝对路径 / 凭据 / 隐私明文（`clean_check.py --staged` 须 0 命中）。
- 行尾保持 CRLF；改动最小化，不做全文件格式化。
- 不擅自推 main；只推分支并开 PR，由业主合并。
- 样式必须走现有设计令牌（`--ishine-*`），否则 `check-theme-tokens` / `check-built-colors` 会拦。

## Acceptance criteria

1. 抽屉内三者顺序为 CTA → 文案行 → 语言选择栏（375px 实测三者 top = 341 / 403 / 450）。
2. 文案在 23 个语种下均为本地化译文，键位对齐守卫通过。
3. 桌面头部外观零变化。
4. `python ops/seo/clean_check.py --staged` → 合计命中 0；`npm run build` → ✅ all checks passed（htmlTotal 4693）。
5. 推送后 `git ls-remote` 与本地 SHA 一致。

## Explicit requirements vs assumptions

**业主原话（不可改写为我的意思）**

- 「Select your country / language」
- 「这个原栏选移动端的语言栏还有没有其他的一些提示方便客户去选择他想要的语言」
- 「我就二十三个国家，二十三个语言，不要再加其他更多的了」
- 「在移动端，我需要在 get in touch 的正下方加一句文案 select your country/language，然后呢，下方是语言选择栏。
  我指的是移动端的 navigation button 展开后的竖状图」
- 「你先生成一个移动端预览图给我看我想要的效果」
- 「没错👍这是我想要的，PC 端则不用改」

**我的假设（未经确认，供业主推翻）**

- A1｜「一句文案」= 纯文字提示行，不可点、不带面板、不承担选择动作。
- A2｜文案随当前语言本地化，而不是全站固定英文。
- A3｜23 个国家 = 现有 23 个语言版本各自的主权国家，一一对应，不新增国家。
- A4｜PC 端不出现该文案，也不出现国家控件。

## Decisions

| # | 决策 | 理由 | 被否决的备选 |
|---|---|---|---|
| D1 | 国家清单 = **23 国 = 23 语言**，一一对应（取 `LANGUAGE_CONFIG.countryCode`），不扩充 | 业主明确「不要再加其他更多的了」；且原有 DDP 报价表里本来就没有 GCC / 土耳其 / 巴西，若按市场口径扩到 43 国，恰好会扩到业主不要的方向 | 按 DDP 市场扩到 43 国；按目标市场补 GCC/TR/BR |
| D2 | 这一行是**文案**，不是控件 | 业主澄清「加一句文案」，并两次否掉了可点控件的版本 | **Superseded**：先前版本「地球图标触发行 + 23 国面板」（`CountryPicker.astro`）已删除 |
| D3 | **只上移动端抽屉，PC 端不改** | 业主「PC 端则不用改」；桌面头部已有紧凑语言胶囊，加一行国家文案会挤压 | 桌面头部也加国家行 |
| D4 | 国名走 `Intl.DisplayNames` 自动本地化、旗面复用现有 23 面 CSS | 新增国名 0 人工翻译、新增图片 0 资源；`LANGUAGE_CONFIG` 已含每个语言的主权国家代码 | 手写 23×23 国名翻译表；新增 23 面旗的 PNG |
| D5 | 语种推导链条抽成共享 helper `current-locale.ts`，并修掉 `SiteHeader` 里 `'/pt-BR'`、`'/pt-PT'` 大写匹配永不命中的问题 | 仓库里同一套链条有三份拷贝，必须一致；大写匹配对不上实际的小写路由（`pt-br` / `pt-pt`），是既有的隐性 bug | 各处各留一份链条；只改新增组件不动旧代码 |

## State

### Done and verified

- [x] 实现：`CountryHint.astro` 文案行插入两处抽屉（`SiteHeader.astro`、`index.astro`），位置在 CTA 下方、语言栏上方。
- [x] i18n：`countryPicker.selectCountry` × 23 语言包逐语种本地化；键位对齐守卫通过。
- [x] 语种判定统一到 `current-locale.ts`；顺带修正 `SiteHeader` 的 pt-BR/pt-PT 大写匹配问题。
- [x] 验证：375px 真实构建截图（CTA=341 / 文案=403 / 语言栏=450）；构建 ✅ all checks passed（4693 页）；守卫 0 命中。
- [x] 提交 `6855ec01` 已推送，`git ls-remote` 与本地 HEAD 一致；PR #194 已更新标题与正文。

### Remaining & blockers

- **待业主合并 PR #194**。
- **待拍板**：这行文案是否要改成可点（点开为 23 国列表）。当前按 D2 是纯文案；若要可点，国家面板的实现思路仍可复用，追加成本小。
- 桌面端按 D3 不做；若后续要加，需另开分支。

### Blockers

- 无技术阻塞。

## Dead ends

| 尝试 | 为什么失败 / 改成了什么 |
|---|---|
| 把「Select your country / language」做成可点触发行 + 23 国面板 | 业主澄清要的是**一句文案**（且要真的移动端预览图）→ 组件删除，改为纯文案行 |
| 用设计图（Living UI 卡片）代替真实构建预览给业主看 | 业主两次纠正后明确要求「先生成一个移动端预览图」→ 改为真实构建 + 375px 无头浏览器截图 + 坐标证据 |
| 国名全部回退成 `us / tr / il` 两字母代码 | `Intl.DisplayNames.of()` 要求**大写**区域码，而 `countryCode` 是小写（CSS 旗面用的就是小写）→ 先 `toUpperCase()` 再查 |
| 构建在宿主机内存不足时反复 OOM（提交额度 21–22 / 23.88 GB） | 本机 Node 需 >2.5 GB 堆，业主释放约 4 GB 后以 4 GB 堆跑绿 |
| 本地预览服务两次被运行时重启打断 | 重启服务即可；截图前先确认端口存活 |
