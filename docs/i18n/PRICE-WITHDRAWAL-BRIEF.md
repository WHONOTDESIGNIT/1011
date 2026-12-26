# 撤价文案批次说明 · iplmanufacturer.com（2026-12-12）

> 对应裁定：`docs/rulings-2026-12-12.md` 的 **P2（公开单价全部撤下）**、**D1（按翻译规范执行）**。
> 价格口径：`docs/pricing-published-ranges.md`（内部阶梯与毛利口径已于 2026-12-25 移出仓库，见 `docs/rulings-2026-12-25.md`）。

## 一、这批改了什么

2026-12-12 业主裁定撤下全部公开单价。**22 个语种全部同步完成**，不是「只改英文面」。

| 类别 | 涉及键 / 位置 | 处理 |
|---|---|---|
| 新增键（8） | `productDetail.gradeMedical` / `gradeNonMedical` / `gradeStandard` / `gradeLowSpec` / `gradeHeader` / `priceHeader` / `priceOnRequest` / `gradeNote` | 22 语种按 `docs/i18n/翻译规范准则-STYLE-GUIDE.md` 各自重写 |
| 新增键（4） | `productDetail.{lumi,euno,alpha,emerald}.specs.clearance.label` | 22 语种本地化（value 恒为 `K222537`） |
| 改写（6 段文案） | `productDetail.contactForQuote`、`productDetail.index.sourcing.facts.1.body`、`servicesPage.privateLabel.terms.rows.1.value`、`clientPage.catalogue.led.priceNote`、`productDetail.euno.priceNote`、`productDetail.index.hud.note`（随命名空间删除） | 22 语种逐条改写为「按配置与数量报价 / 询盘商议」 |
| 删除键 | `productDetail.index.hud`、`productDetail.priceTierQuantities`、`productDetail.ledTierQuantities`、`productDetail.perUnit`、`productDetail.pricingRange`、`productDetail.quantityHeader`、`productDetail.unitPriceHeader`、`clientPage.catalogue.led.compare.price` | 22 语种一致删除 |
| 博客（3 篇 × 22 语种） | `braun-ipl-vs-philips-lumea-long-term-hair-reduction`（$40.69 EXW）、`02-oem-vs-odm-choosing-the-right-manufacturing-model`（$20–$58）、`one-unit-custom-logo-ipl-dropshipping`（单件 DDP $29.10–$37.31） | 按各语言整句改写，未做数字替换式的机翻 |

## 二、改写时的口径约定

1. **不出现任何我们的单价**，包括「from $X」「$X–$Y」「USD X/台」「EXW $X」。
2. 统一句式：**按配置 + 按订单量报价，价格面议（发起询盘商议）**。
3. 「建议零售价 RRP」继续出现（它是品牌方的零售指导），措辞不得改成「我们的价格」。
4. 设备类费（运费、模具费上限、保修延长、验货费）**不在本次撤价范围**，原文不动。
5. 竞品 / 配件 / 行业对比里的数字（$29、$15、$2.5 等）不是我们的报价，保留。
6. 新增的档位词汇按各语言既有术语走：IPL 术语表见风格指南 §2，敬语按各语言全站既有口径（如 es 用 tú、de 用 Sie、ja 用 です・ます体）。

## 三、本批之后仍欠的翻译（与撤价无关的历史缺口）

撤价相关的 22 个语种键**已全部翻译完毕**，不留英文占位。下表是本次之前就存在的缺口，与撤价无关，仍按 D1 走下一批：

| 语种 | 与 en 的缺口（`astro/scripts/_i18n-gap.mjs`） |
|---|---|
| tr / es / fr / de | 183 |
| ro / ar / ru / he / fa / el / pt-BR / pt-PT / nl / id / th / pl / ja / ko / cs / vi | 191 |

> `node scripts/_i18n-gap.mjs` 可随时复算。缺口落在 `productDetail`（每语种 46–48）、`servicesPage`（127）、`aboutPages`（6）等命名空间。
> 本轮顺带清掉了历史遗留的 6 个多余键（`productDetail.{alpha,emerald}.features.sapphireIceFeelingCooling`、`productDetail.hebe.features.comfortIceFeeling`）——它们是上一轮冷却裁定改名后留下的死键。

## 四、下一个人必须守住的规则

1. **任何新的价格数字上站前，先看 `docs/pricing-published-ranges.md`。** 该文件是仓库内定价的唯一权威源；完整阶梯与底价不在仓库内。
2. 改 `astro/messages/en.json` 的价格相关键时，**22 个语种必须同一提交改完**，键结构保持完全一致（风格指南 §1.1）。
3. 语种文件**不要整体 JSON round-trip**：en.json 会被重排键序，语种文件会丢结构（de.json 曾多出 en.json 没有的键）。用定点替换。
4. 校验：`node scripts/_i18n-gap.mjs`（缺口）、全站单价指纹扫描（见下）、`npm run build` 全绿。
