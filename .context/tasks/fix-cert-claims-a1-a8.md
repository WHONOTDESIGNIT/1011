# fix(cert-claims): A1-A8 certification-claim conflicts, 23 locales

日期：2026-12-31
分支：`fix/cert-claims-a1-a8`（基于 origin/main `65123ea6`）

## 决定

站点页面把 ISO 13485 / MDSAP 写成「我们持有」，而同站的 `public/llms.txt`、
`src/data/agent-contract.json` 与 23 个语种的页脚都写着「2026-04-03 失效，当前不持有」。
**以契约口径为准**：认证现状的唯一事实源是契约与页脚已经统一的「不当前持有」，
页面全部改过去，而不是反过来。

同时修掉 Eirene 的定位错误（线上契约写明它是电池供电自研案例，不是敏感肌定位机型）
与 CE 的措辞错误（CE 是 marking，不是 certification）。

## 为什么不是「保留现在时」

`docs/claims-evidence.md` 的 C-007 记载 2026-12-25 业主裁定「站点以现在时陈述持有
ISO 13485 / MDSAP」。该行已被 2026-12-29 的契约对齐推翻：

- `public/llms.txt`：「ISO 13485 and MDSAP expired on 2026-04-03 and are NOT currently held」
- `src/data/agent-contract.json`：「lapsed on 2026-04-03 … NOT held now」
- 23 个语种的 `teamPage.footer.certInfo` 与 `develoCore.certLine1`：本来就是「not currently held」

C-007 已按「Superseded by」改写（保留旧措辞，不删）。

## 改动面

| # | 冲突 | 处理 |
|---|---|---|
| A1 | /about 的 Certifications 字段以句号收尾声称持有 | 23 语种改为「不当前持有」+ 失效日期 |
| A2 | /about 认证状态第 2 条只讲「是什么」 | 同上，补上不持有与日期 |
| A3 | 3 个页面的徽章「Certified × ISO 13485」「Compliant × MDSAP」+ 标题 + 副文 + 卡片描述 | 徽章标签改为「不当前持有」（模板层换标签键），标题与副文改为陈述现状 |
| A4 | 5 个页面的页脚把两个标准名并排渲染 | 模板层改为渲染 `teamPage.footer.certInfo`（已经是正确口径） |
| A5 | 团队页徽章与两张卡片描述 | 同 A3 |
| A6 | 「CE certified products」 | 改为「CE marked products」（23 语种） |
| A7 | Eirene 敏感肌定位 | 改为电池供电自研案例（标题/描述/类型/特性/目录），`features.hypersensitiveSkinFocus` 改名为 `features.batteryPoweredDesign` |
| A8 | 组件页 `compliance.items.iso13485` 装的是 IEC 62471 报告 | 新增 `iec62471` 键（沿用各语种原译文），`iso13485` 键改为真实状态 |

另外：`public/supplier.json` 的 `compliance.iso13485.status` / `mdsap.status`
由 "current certification" 改为「不当前持有」；三处死键（`home.qualitySection.title`、
`home.qualitySection.stats`、`home.features.certifiedExcellence`）与四个
`home.qualitySection.items[*].description` 删除（模板零引用，且原文是虚假声明）。

## 新守卫

`astro/scripts/check-cert-status-parity.mjs`（已接入 build 链）：

1. 每个语种的状态句必须含该语种自己的「当前不持有」标记短语
   （登记在 `astro/scripts/cert-status-markers.json`，短语取自各语种 `teamPage.footer.certInfo`）；
2. 模板层：ISO 13485 / MDSAP 的徽章标签必须是 notHeld 标签；页脚不得再并排渲染两个标准名；
3. `public/supplier.json` 的 ISO/MDSAP status 必须写明不持有，不得出现 "current certification"；
4. `public/llms.txt` 必须同样写明不持有。

## 证据

- 线上 MCP 契约：`get_product('eirene')` → Type "Battery-powered home IPL device"、
  `cleared_under_k222537: false`；`agent-contract.json` instructions 明写
  "Eirene … not a hypersensitive-skin positioning model"
- 线上 `llms.txt` 与 `supplier.json` 的认证现状口径
- `docs/claims-evidence.md` C-001 / C-002 / C-003（真实持有的项）
