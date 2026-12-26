# 裁定记录 · iplmanufacturer.com（2026-12-25 · i18n 与合规措辞）

> 本轮记录三项**实测**缺陷的修复，以及 2026-12-25 业主对 ISO 13485 / MDSAP 对外口径的裁定。
> 相关文件：`docs/claims-evidence.md`（证据台账，C-007）、`astro/public/llms.txt`（机器可读口径，v2.15）、
> `astro/messages/en.json`（页面文案权威源）、`docs/i18n/翻译规范准则-STYLE-GUIDE.md`（语种规范）。

---

## 一、三个实测缺陷

| # | 缺陷（实测数字） | 本轮执行 |
|---|---|---|
| 1 | 页脚合规句是**硬编码英文**（`SiteFooter.astro`），全站每页每语种都显示英文 | 改为 `{t(locale, 'teamPage.footer.certInfo')}`；同一页的 "Return Policy" 也改用 `auxPages.returnPolicy.breadcrumb`（同一类缺陷，不新增键） |
| 2 | FDA 510(k) 被写成 approval（批准上市）而不是 clearance（准上市许可）：**41 个键、376 处**译文 | 21 语种逐条审校改成 clearance 措辞；新增守卫 `check-fda-wording.mjs`（修复前 **376 处**红） |
| 3 | 21 个语种各缺 132–140 个英文键，合计 **2,900 条**（含 `compliance-handover` / `new-category-entry` / `no-moq` 三个整页英文的服务页） | 全部补齐；新增守卫 `check-locale-key-parity.mjs`（修复前 **2,900 项**红） |

## 二、ISO 13485 / MDSAP 对外口径（业主 2026-12-25 裁定）

| # | 裁定 | 执行 |
|---|---|---|
| P1 | 对外统一写 **"ISO 13485 and MDSAP"**，不写任何日期限定语 | **28 个键 × 22 语种**统一改为陈述式；页脚那句按业主原话落地 |
| P2 | 21 个语种里有 6 个键至今写着被注入的贴牌文案（"Private label and gift box" / "Private label" / "Gift box"） | 一并改正为标准名；新增守卫 `check-iso-cert-wording.mjs`（修复前 **683 项**红） |
| P3 | 证据台账的**证书状态记录移出仓库** | C-007 只留声明与证据类别；证书状态、有效期与复审计划移到仓库外的机器状态目录 |

> **说明**：P1 是对外文案口径裁定。证书本身的状态记录不写在公开仓库里，改存机器状态目录；仓库内只留「我们持有 ISO 13485 / MDSAP」与证据指针。
> 若证书状态变化，文案需同步回改——回改点是同一批 28 个键 × 22 语种，外加 `llms.txt` 与本文件。

## 三、工具链修正（这轮暴露的三个问题）

1. **语言包写入器不登记数组元素**：`items.0.title` 这类**替换**会静默失败（note 写着 `NO TRANSLATION`，
   但值其实没变）。已修：扫描器登记数组下标，替换路径支持数组元素。修复后重放前两轮，回收 **41 处**此前丢失的数组键。
2. **FDA 审校清单生成脚本同样不展开数组**：数组里的 FDA 文案从未被审过。守卫改成展开数组后，
   一次暴露 **301 处**未审文案（原先只报 56 处）。
3. **守卫词表改为按语义分层**：approval 词禁用；permission / clearance 词不判漂移——
   es/pt/it/ro/fr 的 *autorizado / autorização / autorizare*、ar 的 *تصريح*、tr 的 *izin*、
   vi 的 *cấp phép*、th 的 *ได้รับอนุญาต*、ru 的 *допуск*、el 的 *άδεια*、cs 的 *povolení*、
   ja 的 *認証*（用于 CE）等，都是各语种 510(k) 的法定说法。真正禁用的是 *approval* 家族：
   es *aprobado*、fr *approuvé*、it *approvato*、de *freigegeben / zugelassen*、cs *schválen*、
   ja *承認*、ko *승인*、nl *goedgekeurd*、pl *zatwierdzona*、pt *aprovado*、ro *aprobat*、
   ru *одобрено*、th *อนุมัติ*、tr *onaylı*、vi *phê duyệt*、ar *معتمد / اعتماد / موافق*、fa *تأیید*。

## 四、第二轮裁定（2026-12-25 晚）：过期这件事不公开写死

业主原话：**不要写死守卫**——ISO 13485 与 MDSAP 的状态不公开写死，「明确过期」留在明面上等于把客户拒之门外。

| # | 裁定 | 执行 |
|---|---|---|
| Q1 | **证书状态不公开写死**：仓库（公开面）与 `llms.txt` 里不再出现「持至某日 / 非现行」这类表述 | `llms.txt` 三条变更记录 + 本文件 + 五份 docs + workflow 与页面注释里的过期表述全部清掉；`locale-forbidden.json` 换回不含过期语义的旧坏值表 |
| Q2 | **守卫不写死任何一项认证**：删掉 `check-iso-cert-wording.mjs`（13 个 ISO 键硬编码 + 「过期口径」注释） | 新守卫 `check-cert-claim-parity.mjs`：键集合由英文源推导，规则只有「与英文源对齐」——标准号集合一致 / 标准名不得加注 / 不得多出数字 / 不得夹带别处文案 / 自然语言必须翻译。脚本里没有任何认证现状语义 |
| Q3 | **证书状态记录移出仓库** | C-007 只留声明与证据类别；状态、有效期与复审计划写进 `..\_machine\` 机器状态目录（沿用本仓库既有的 sanitised record 惯例） |
| Q4 | `check-brand-facts-consistency.mjs` 的 `iso-current-claim` 规则与裁定冲突 | 该规则删除（它禁止写「我方 ISO 13485 现行资质」，正是本轮要写的东西）；其余事实基线不动 |
| Q5 | 守卫的形状判定曾把「无小写词」的值全当标准名 | 收紧为「含编号或含已知体系名」，并修掉三处实测假阳性：西语/荷兰语的 `en 2022`（小写 en 被当标准族 EN）、日韩的 `CEマーク`（标准号与文字相连）、波斯语的波斯数字年份（`Number('۲')` 是 NaN） |

### 本轮实测并修掉的认证槽漂移（13 个键 × 21 个语种）

| 类别 | 键 | 处数 |
|---|---|---|
| 值被写成英文营销句 | `auxPages.iplForBrands.hero.trust.0.head`、`auxPages.iplForBrands.compliance.badges.0.title`、`auxPages.iplForBrands.compliance.badges.0.body`、`componentsFilter.compliance.items.iso13485`、`componentsLamp.compliance.items.iso13485`、`aboutPage.timeline.items.2.event` | 21 × 6 = **126** |
| 口径漂移（标准号集合与英文源不一致） | `auxPages.iplForBrands.hero.trust.2.head`（CE → CE (MDR)）、`auxPages.iplForBrands.compliance.docs.2`（CE → CE / MDR）、`componentsCooling.compliance.items.mdr`（缺 CE，且把「无 MDR 证书」写成「已备好 MDR」） | 21 × 3 = **63** |
| 页脚句为空 | `homepage.footer.fdaSupport` | **21** |
| 英文回退（与英文源逐字相同） | `servicesPage.productionAssembly.standards.items.2.standard`、`develoCore.clone.quality.badgeCeMarked`、`develoCore.clone.quality.item2.title` | 5 + 2 + 1 = **8** |

改完这 13 个键后，通用守卫在本分支全绿；对照组（main 的语言包）同一守卫 **260 条**判定——
main 至今带着这 126 处贴牌句、63 处口径漂移与 21 处空页脚句。

> 回改点：同一批 13 个键 × 21 个语种 + `llms.txt` + 本文件。
