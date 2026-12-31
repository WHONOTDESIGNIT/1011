# Claims evidence ledger

Every first-party conformance claim on the site must have a row here. A claim that
cannot point at a row gets deleted, not softened (see `AGENTS.md`).

This file is the **sanitised** record: what was checked, against what class of
document, when, and by whom. File names, page numbers, certificate scans and the
certificate-status record live outside the repo in the machine-state folder,
because they carry customer and applicant detail that has no business in a
public repository.

Scanning rules use this ledger as their allowlist: a sentence asserting "we
comply with / hold / are certified for X" is acceptable when it maps to a row,
and is a finding when it does not.

| ID | Claim (short) | Evidence class | Status | Checked |
|---|---|---|---|---|
| C-001 | Per-platform IEC 62471 photobiological reports, issued by a CNAS-accredited laboratory, applicant Shenzhen iShine Technology Company Limited | Five CNAS IEC 62471 reports, one per model code: SKN001, SKN002, SKN005, SKN006, RoseSkinCo Lumi. Applicant page present in each | verified | 2026-10-21 |
| C-002 | FDA 510(k) K222537 covers SKN001, SKN002, SKN005, SKN006 and RoseSkinCo Lumi | Third-party MDSAP audit report states the 510(k), MDL and ARTG numbers were achieved for exactly those models | verified | 2026-10-21 |
| C-003 | EN 60335-1 + EN 60335-2-23 low-voltage safety file for the CE/UKCA platforms | CE LVD reports and certificates, UKCA safety reports, EU declarations of conformity, PSE and CU files for SKN002 LUMI, SKN003 Pro (Helix), SKN004 Themis, SKN010 Venus, SKN011 Lumi2 | verified | 2026-10-21 |
| C-004 | EN IEC 55014-1 / 55014-2 EMC assessments | CE and UKCA EMC reports for SKN003 Pro and SKN011 only | verified, **scope-limited** | 2026-10-21 |
| C-005 | EMC for the FDA-cleared platforms (SKN001 / SKN002 batch) | IEC 60601-1-2 (CISPR 11) test report from an accredited laboratory, medical electrical equipment | verified | 2026-10-21 |
| C-006 | What the CNAS photobiological reports actually cite | All five reports read end to end: they cite IEC 62471:2006 and nothing else. No 60335, no 60601, no 55014 anywhere in any of them | verified — **do not attribute 2-23 to these reports** | 2026-10-21 |
| C-007 | **ISO 13485 and MDSAP are NOT currently held.** Both lapsed on 2026-04-03 after the factory relocation; re-certification restarts at the new site once staff complete the move, with no guaranteed date | The certificate record itself — validity dates, renewal plan — is **not kept in this repository**: it sits with the other machine-state records, like the certificate scans and the file names. What this row carries is the claim and its evidence class. **Superseded 2026-12-31:** the owner ruling of 2026-12-25 that the site states ISO 13485 and MDSAP in the present tense ("we are certified") is superseded by the 2026-12-29 alignment of `public/llms.txt` and `src/data/agent-contract.json`, which both say the certifications lapsed on 2026-04-03 and are not held now — and by the site footers, which already said "not currently held" in all 23 locales. The 2026-12-25 wording was the last place on the site still claiming a holding | owner-ruled — **any present-tense "we are certified for ISO 13485 / MDSAP" wording is a regression**; the site must state that they are not currently held, with the lapse date | 2026-12-31 |

| C-008 | Model-to-platform mapping for the K222537 clearance, used to annotate which product pages carry the FDA 510(k) clearance | Owner confirmation, 2026-12-12: **SKN001 = Euno**, **SKN002 = Lumi (the RoseSkinCo Lumi)**, plus a second owner confirmation the same day: **SKN005 = Alpha**, **SKN006 = Emerald**. SKN009Pro is not mapped and is not a released model | owner-confirmed mapping, **four models** | 2026-12-12 |
| C-009 | **One indicative unit-price range is published per product page** (2026-12-25); the configuration grade table still reads "on request" | Owner ruling, 2026-12-25 (P9) supersedes the 2026-12-12 (P2) withdrawal of list prices. The published ranges live in `docs/pricing-published-ranges.md`; the full tier ladder and the gross-margin figure are kept **outside this repository** | owner-ruled — **any price number outside the published ranges is a regression** | 2026-12-25 |
| C-010 | "Medical grade" / "Non-medical grade" describe the power supply and the build specification (adapter, cord length, output) — **not** a regulatory clearance | The cost file carries a 医疗版 / 普通版 / 非医疗版 BOM per platform (e.g. SKN002 医疗3米 12V3A vs 非医疗3米 12V2.5A), and the site's own power-supply copy already defines the medical-grade adapter as the regulated-retail build. **Lumi 2 (SKN011) has a medical-grade build but is not inside K222537**, so its page carries the grade label with no clearance wording | verified as a build description, **never as a clearance claim** | 2026-12-12 |
| C-011 | **Emerald IPL has no cooling.** Its product subtitle is the design label "Emerald Design IPL"; the Cooling specification row reads **None** | Owner correction, 2026-12-14: the subtitle "Advanced Cooling for Sensitive Skin" was a hard error and the product has no cooling at all. The sapphire-ice and TEC-with-metal-heat-transfer wording is deleted in all 22 locales, and the Cooling row now states None rather than a cooling technology. Alpha keeps a standard cooling row on the same ruling; **Hebe is superseded by C-015** and now carries ice-cooling contact | owner-ruled — **any cooling claim for Emerald is a regression** | 2026-12-14 |
| C-012 | **Every product carries a 12-month warranty, extendable to 48 months at USD 5 per unit.** The term is identical in all 22 locales | Owner ruling, 2026-12-12 (B4). The ruling was applied to `en.json` only, so the 21 translations kept publishing a two-year term and each product page contradicted its own footer in every language but English. All 22 locales now state 12 months; the three models that had no warranty row at all (Lumi 2, Eirene, LED Therapy Mask 002A) now carry one; the warranty post, the distributor post and the proforma-invoice post follow the same term | owner-ruled — **any warranty term other than 12 months / 48 months at USD 5 per unit is a regression** | 2026-12-14 |
| C-013 | **Golden Luxury IPL (Wooden) has ice cooling on a metal contact surface, not sapphire.** Its Cooling row and its feature card read ice-cooling contact | Owner ruling, 2026-12-14: "Golden Luxury has ice cooling, but it is not sapphire ice cooling". This supersedes the 2026-09-19 entry that put Wooden in the no-ice-point group with a standard cooling row. The sapphire wording is deleted from the product page, the feature card and llms.txt in all 22 locales. No temperature or setpoint row is published, because no measured figure exists for this model | owner-ruled — **any sapphire claim for Golden Luxury is a regression** | 2026-12-14 |
| C-014 | **The lower figure of every published range is the unit price at 5,000 units and above; the upper figure is the price at 1–499 units.** Both are USD, EXW, untaxed | Owner ruling, 2026-12-25 (P9-a). The figures come from the factory ladder maintained outside this repository; the LED three use the historical ladder the owner supplied on 2026-10-13 | owner-ruled — the 5,000+ figure is the floor of the published range; a tier price or any lower number is a regression | 2026-12-25 |
| C-015 | **Hebe IPL has ice cooling on a metal contact surface, and it has no AI skin sensor.** The Cooling row reads *Ice cooling on a metal contact surface*; the selling point is ice-cooling contact, and the Safety Lock is retained | Owner ruling, 2026-12-28: Hebe is not an AI skin sensor, so that selling point comes out and ice contacting takes its place, with the Cooling row changed to match. This supersedes the 2026-09-19 entry that put Hebe in the no-ice-point group with a standard cooling row, and the C-011 note that Hebe keeps a standard cooling row. The "AI Skin Sensor" selling point was never a Hebe feature — Hebe carries no skin-tone sensor row at all, while eight sibling platforms state theirs as "No" — so it is deleted from all 23 locales: the product-page tagline, the mega-menu card, the home product card, the two team-page taglines, the develo showcase and the product-index card, plus the product description, the badge and the catalogue best-for cell | owner-ruled — **any AI or skin-sensing claim for Hebe is a regression**, and so is any sapphire claim; no temperature or setpoint row is published, because no measured figure exists for this model | 2026-12-28 |
| C-016 | **Entity identifiers published for machine-readable matching: unified social credit code 91440300MA5GW6335H, DUNS 620658743, FDA establishment registration FEI 3021338880** | The same three values were already published in `llms.txt` (Entity & branding); this change repeats them in the Organization JSON-LD `identifier` block and in the new `astro/public/supplier.json`. They are checkable in the China National Enterprise Credit Information Publicity System (gsxt.gov.cn), the D-U-N-S Lookup, and the FDA device registration & listing database respectively. No new fact is introduced by this change | verified — the identifiers were already on the public record before this change | 2026-12-29 |
| C-017 | **The live third-party B2B directory profiles of this company are published in `llms.txt`, in the Organization JSON-LD `sameAs`, and in `supplier.json`** | Each URL was opened and read on 2026-12-29: the gotosuppliers and suppliergo profiles name the same legal entity and the same website. The go4worldbusiness profile is deliberately **not** listed: it names the company "Shenzhen Ishine Technology Co., Ltd" and labels it "Supplier from Hong Kong", which contradicts the registered entity, so it stays out until that profile is corrected | verified — the two linked profiles were fetched on 2026-12-29 | 2026-12-29 |
| C-018 | **Eirene is a battery-powered home IPL developed in-house as an early in-house battery-IPL development case.** It is not a hypersensitive-skin positioning model, and it is not an FDA 510(k) cleared model (K222537 does not cover it) | The live MCP contract (`src/data/agent-contract.json`, aligned 2026-12-29) states: "Eirene is iShine's self-developed battery-powered home IPL representative project (early in-house development case) — not a hypersensitive-skin positioning model", and `get_product('eirene')` returns Type "Battery-powered home IPL device" with `cleared_under_k222537: false`. The site's own product card tagline already said "Battery-build-in IPL, Cordless IPL"; the detail page said "hypersensitive skin" | verified against the live contract and the live tool — **any hypersensitive-skin positioning for Eirene is a regression** | 2026-12-31 |

## Two families, not one

The site sells devices that travel two different regulatory routes, and the EMC
standard differs between them:

- **FDA route** (SKN001, SKN002, SKN005, SKN006, RoseSkinCo Lumi): 510(k) K222537,
  per-platform IEC 62471 reports, EMC to **IEC 60601-1-2**.
- **CE / UKCA route** (SKN002 Lumi, SKN003 Pro / Helix, SKN004 Themis, SKN010
  Venus, SKN011 Lumi2): low-voltage safety to **EN 60335-1 + EN 60335-2-23**,
  EMC to **EN IEC 55014-1 / 55014-2**.

A sentence that says the photobiological reports sit "alongside the 55014 EMC
assessments and the 60335-2-23 safety file for the same units" merges the two
families and is therefore wrong for the FDA-cleared platforms. Write the routes
as two sentences, or say "the CE and UKCA platforms" explicitly.

## Open items
  - Owner note, 2026-12-12: the ISO 13485 / MDSAP certificate record and its renewal plan are kept in the machine-state folder, outside this repository. Nothing about it is published.
- Owner ruling, 2026-12-25 (site wording): the site states ISO 13485 and MDSAP in the present tense. **Superseded 2026-12-31.** The 2026-12-29 contract alignment ("lapsed on 2026-04-03, NOT held now") and the footers that already read "not currently held" in all 23 locales are the governing wording; the quality sections, the badge labels and the footer certification line have now been brought in line with them in the same round, and `scripts/check-cert-status-parity.mjs` fails the build if the two drift apart again. The certificate record moved out of this repository in the same round — if it changes, the wording has to be revisited in the same keys and in `llms.txt` and `supplier.json`.

- The two sentence-level fixes these rows demanded are done on
  `content/cluster-b-ready`: "every IPL platform we build" is now "the five
  platforms inside our FDA clearance", the FDA and CE routes are written as two
  sentences, and the FAQ no longer claims the photobiological reports cite
  60335-2-23 (C-006).
- The IEC 60335-2-113 references in six older posts are procurement advice
  ("ask the factory for the 2-113 report"), not first-party claims. Whether that
  advice is correct for this device class is a content-accuracy question, tracked
  separately. Until it is decided, 189 occurrences remain in the 21 translations
  and are listed as known drift in `astro/scripts/claims-parity.json`.
