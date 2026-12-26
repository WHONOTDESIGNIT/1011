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
| P1 | 对外统一写 **"ISO 13485 and MDSAP"**，删掉 "were held until 3 April 2026 and are not current." | **28 个键 × 22 语种**统一改为陈述式；页脚那句按业主原话落地 |
| P2 | 21 个语种里有 6 个键至今写着被注入的贴牌文案（"Private label and gift box" / "Private label" / "Gift box"） | 一并改正为标准名；新增守卫 `check-iso-cert-wording.mjs`（修复前 **683 项**红） |
| P3 | 证据台账的**证书状态记录不变** | C-007 保留「持至 2026-04-03、未续期、复审自 2027-02 起」的事实，同时登记本次文案裁定 |

> **说明**：P1 是对外文案口径裁定，不改变证书本身的状态记录。C-007 仍记着证书持至 2026-04-03。
> 若复审时间变动，文案需同步回改——回改点是同一批 28 个键 × 22 语种，外加 `llms.txt` 第 69 行与本文件。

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
