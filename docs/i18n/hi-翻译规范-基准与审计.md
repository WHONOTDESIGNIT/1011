# 印地语（hi / hi-IN）翻译规范基准文档 — iShine IPL 官网（iplmanufacturer.com）

> 调研日期：2026-12-25 · 调研方法：遵循《翻译规范准则-STYLE-GUIDE》§4-B「小语种本地化对照基准获取流程」（web_search + web_fetch 实抓；未使用任何黑名单平台作为基准）
> 目标：新增第 23 个语言 **हिन्दी (hi-IN)**，对应语言包 `astro/messages/hi.json`（调研时点尚未建立，随后随印地语上线一并提交）
> 现状（只读核查，未改动仓库）：`astro/src/config/i18n.ts` 中已存在 `hi` 占位项（`enabled: false`，`nativeName: "हिन्दी"`，2026-12-25 加入），`REGION_CONFIG` **无 hi 条目**，`astro/src/lib/payment-solutions.ts` 的 `PRIMARY_BY_LOCALE` **无 hi 条目**。
> 英文源：`astro/messages/en.json`（28 顶层 key / 6289 叶子；本次抽取 homepage、servicesPage、productDetail、nav、common、aboutPages、productsPage、componentsLamp 共 **3164 条**作为术语语料）
> 本文档提供「基准 + 规范」本身；文中涉及仓库现状的描述为调研时点快照。

---

## 一、调研基准来源

### 1.1 来源清单（14 个页面，全部实抓成功）

| # | 来源（发布方） | URL | 类型 | 访问日期 | 用途 |
|---|---|---|---|---|---|
| 1 | Philips India 官方商城 — Philips Lumea | https://www.shop.philips.co.in/pages/philips-ipl-lumea | 品牌官网（印度官方站） | 2026-12-25 | 术语：IPL technology、hair reduction、skin tone、lamp、flashes、attachment、session minutes；印度市场话术「Best suitable for Indian skin and hair type」 |
| 2 | Philips India 官方商城 — Lumea Get Started | https://www.shop.philips.co.in/pages/philips-lumea-ipl-get-started-1 | 品牌官网（印度官方站） | 2026-12-25 | 术语：reduce unwanted hair、light pulse、SmartSkin sensor、replacement lamp；IPL 与沙龙激光区别的标准表述 |
| 3 | The Plush Co.（印度本土品牌） | https://theplushco.com/collections/ipl-handsets/products/ipl-laser-hair-removal | 品牌官网 | 2026-12-25 | **印度数字分组实例（9,99,999 / 10,00,000 Flashes）**、₹、认证行（FCC, CE, RoHS, EMS, PSE, FDA）、能量（J）、波长（nm）、脉宽（ms）、肤色/发色适配、FDA-cleared 表述 |
| 4 | VGR India（印度本土品牌，官网 vgrofficial.in） | https://vgrofficial.in/products/vgr-v-716-laser-hair-removal-machine-white | 品牌官网 | 2026-12-25 | 术语：home-use IPL (Intense Pulsed Light)、ICE-cooling care mode、painless、all skin types；印度本地实体与客服表述 |
| 5 | Signaxo（印度本土品牌） | https://signaxo.com/products/signaxo-shine-ipl-laser-hair-removal-device | 品牌官网 | 2026-12-25 | 肤色分型表（Fitzpatrick I–VI）、patch-test 与 aftercare 流程、印度买家问句「Is IPL Safe for Indian Skin?」 |
| 6 | Semino（印度本土品牌） | https://semino.in/ | 品牌官网 | 2026-12-25 | 品类命名（Home IPL / At-Home IPL Laser Hair Removal Handset）、₹ 价格写法（₹18,999.00）、功效短句式 |
| 7 | Bondi Body（**非印度市场页面**：该产品页以 £ 定价、UK/EU 配送） | https://bondi-body.com/collections/our-range/products/bondi-body-v2-laser-at-home | 国际品牌页面（仅借术语） | 2026-12-25 | **仅**取肤色/发色适配表措辞（Suitable / Not suitable）与 hair reduction 与 hair removal 的区分、临床免责声明结构；**不作为印度市场语气基准** |
| 8 | Value Verse India（印度本土品牌） | https://www.valueverseindia.com/ | 品牌官网 | 2026-12-25 | 印度电商格式：₹ 与小数位、COD/UPI、Free shipping across India、时效表述（仅取格式，不取语气） |
| 9 | Bureau of Indian Standards（印度标准局，**官方印地语**） | https://www.bis.gov.in/?lang=hi | 监管机构 + 官方印地语 | 2026-12-25 | 印地语法规术语官方译法：मानक / प्रमाणन / अनुरूपता / आयातक / परीक्षण सुविधाएँ / शुल्क；标准印地语官方语域 |
| 10 | BIS 产品认证（**官方印地语**） | https://www.bis.gov.in/product-certification/?lang=hi | 监管机构 + 官方印地语 | 2026-12-25 | 「标记/认证」官方印地语：**अंकन**、प्रमाणीकरण प्रक्रिया、अनिवार्य प्रमाणन、उत्पाद प्रमाणन |
| 11 | Skinaa Clinic（斋浦尔） | https://skinaaclinics.com/concerns/hair-removal | 诊所 | 2026-12-25 | 临床术语与栏目命名：IPL Laser hair removal、hirsutism、treatment、consultation、concerns |
| 12 | Auraa Skincare Clinic（海得拉巴） | https://auraaskincare.com/treatments/laser-hair-removal | 诊所 | 2026-12-25 | 印度肤色临床表述：Fitzpatrick IV–VI、test patch、fluence/energy、session、selective photothermolysis |
| 13 | HairMD India（印度皮肤科） | https://www.hairmdindia.com/treatment/Laser-Hair-Removal/questions/is-laser-hair-removal-safe | 诊所 / 医生内容 | 2026-12-25 | **关键合规依据**：「The correct term endorsed by the CDSCO and USFDA is permanent hair reduction, not permanent hair removal」；cosmetic dermatology 分类；PCOS / PCOD 表述 |
| 14 | Tune Clinical Aesthetics（钦奈） | https://tuneaesthetics.com/is-ipl-and-laser-hair-removal-the-same-or-different | 诊所 | 2026-12-25 | IPL 与激光的区分表述、permanent vs semi-permanent hair reduction、suitable skin tones |

> 抓取方式：14 个 URL 全部经 web_fetch 直抓返回正文（HTTP 200）。第 7 项为非印度市场页面，已在类型列标出并限定用途。

### 1.2 未能抓取的候选（据实记录，不作为基准引用）

| 候选 | URL | 结果 |
|---|---|---|
| CDSCO 官网首页 | https://www.cdsco.gov.in/ | web_fetch 网络请求失败（network request failed），未纳入 |
| BIS 已发布标准页 | https://www.bis.gov.in/standards/published-standards?lang=hi | web_fetch 请求超时，未纳入 |
| spargut.com 印地语版 IPL 条目 | https://spargut.com/hi?p=4412768 | Cloudflare 人机验证拦截（安全验证页），未纳入 |
| The Plush Co. 印地语版本 | https://theplushco.com/?locale=hi | HTTP 200 但**无印地语内容**（天城文字符数 = 0） |
| VGR India 印地语版本 | https://vgrofficial.in/?locale=hi | HTTP 200 但**无印地语内容**（天城文字符数 = 0） |

### 1.3 重要观察（影响基准组合）

1. **印度主流 IPL 品牌官网基本不发布印地语版本**（Philips India、The Plush Co.、VGR、Semino 均只有英语；The Plush Co. 与 VGR 的 `?locale=hi` 实测无印地语内容）。因此印地语**风格基准**只能由两条腿拼成：「印度本土品牌英语页（术语与市场话术）」+「印度监管机构官方印地语页（法规术语与语域）」。这不违反 §4-B「以目标语言市场本土企业的真实网页为基准」，但必须显式声明。
2. 印度零售端大量存在 **Hinglish**（印地语拉丁转写），如源 3、源 5 的买家评价为「Sahi product hai, kaam chal jaata hai ache se」。**这是买家口语，不是站点文案语域**，不得作为风格基准；仅在此作为「读者预期」记录。
3. 印度市场对 IPL 设备的核心区分点是**肤色适配**（Fitzpatrick I–VI、Indian skin tone、fair to wheatish skin），比欧洲市场更强调。印地语版本必须保留这些信息点，不得因翻译而弱化。

---

## 二、印地语核心术语基准

> 说明：以下为**建议译法**，由 §1.1 的实抓页面归纳 + 印地语语法规则推导得出；**尚未经过母语审校**，标 ⚠ 者为需母语审校确认项（见 §6）。
> 转写列使用 ISO 15919 风格简化转写，仅供检索对照，不进入页面。

### 2.1 产品与品类术语

| English | हिन्दी（天城文） | 转写 | 用法备注 |
|---|---|---|---|
| IPL hair removal device | आईपीएल बाल हटाने वाला डिवाइस | āīpēl bāl-hatānē wālā ḍivais | 首次出现用全称；之后一律「IPL डिवाइस」。**禁用「मशीन」**（见 §4.1） |
| IPL device（产品/平台） | IPL डिवाइस | — | 拉丁 IPL + 天城 डिवाइस，不写成「आईपीएल डिवाइस」 |
| at-home / home-use | घर पर उपयोग करने योग्य | ghar par upyōg kar nē yogy | 作定语；名词短语用「घरेलू उपयोग」 |
| home IPL | घरेलू IPL | gharēlū IPL | 品类名 |
| hair removal | बाल हटाना | bāl hatānā | 名词化用「बाल-हटाना」 |
| unwanted hair | अनावश्यक बाल | anāvaśyak bāl | 印度诊所高频（源 11、13） |
| body hair | शरीर के बाल | śarīr ke bāl | |
| permanent hair reduction | स्थायी बाल कम करना | sthayī bāl kam kar nā | **合规首选**。禁用「स्थायी बाल हटाना」（源 13 明示） |
| hair reduction | बाल कम करना | bāl kam kar nā | |
| regrowth | वापस उगना | vāpas ug nā | 散文用；名词化「पुनर्वृद्धि」 |
| skin | त्वचा | tvacā | **禁用「चमड़ा」**（动物皮，见 §4.11） |
| hair follicle | बालों का रोमकूप | bālōṁ kā romkūp | 印地语生物 / Ayurveda 通用词 |
| melanin | मेलेनिन | melenin | |

### 2.2 部件与技术规格术语

| English | हिन्दी | 转写 | 用法备注 |
|---|---|---|---|
| device | डिवाइस | ḍivais | 阳性（नया डिवाइस） |
| lamp | लैंप | laimp | |
| quartz lamp | क्वार्ट्ज लैंप | kvārṭj laimp | 专名式写法（源 3、7） |
| quartz tube | क्वार्ट्ज ट्यूब | kvārṭj ṭyūb | |
| lamp cartridge | लैंप कार्ट्रिज | laimp kārṭrij | en.json `homepage.mega.components.lamp` = Lamp Cartridges |
| flash / flashes | फ्लैश | phlaiś | 数：फ्लैश；「फ्लैश की संख्या」 |
| light pulse | प्रकाश पल्स | prakāś palś | 勿用「प्रकाश की किरण」（会被误解为激光） |
| energy | ऊर्जा | urjā | |
| energy density / fluence | ऊर्जा घनत्व | urjā ghana tva | **禁用「प्रवाह」**（= 流量） |
| energy level / intensity level | ऊर्जा स्तर | urjā star | en.json 有 9 Intensity Levels |
| energy setting | ऊर्जा सेटिंग | urjā sēṭiṅg | |
| pulse duration (FWHM) | पल्स अवधि | palś avadhi | FWHM 保留拉丁 |
| wavelength | तरंगदैर्घ्य | taraṁgdairthya | 数值保留拉丁数字（510–1100 nm） |
| treatment window | उपचार क्षेत्र | upchār kṣetra | ⚠ 直译「उपचार खिड़की」不可用（见 §6） |
| treatment area | उपचार क्षेत्र | upchār kṣetra | 与上条同形，统一用词 |
| skin tone sensor | स्किन टोन सेंसर | skin ṭon sensor | 或「त्वचा रंग संसर」；AI Skin Sensor 中 AI 保留拉丁 |
| sapphire cooling | सैफेयर कूलिंग | saiphayar kūliṅg | 源 3 有 Sapphire Ultra / Sapphire Pro 品类 |
| ice cooling / ice-plate cooling | आइस कूलिंग / आइस प्लेट कूलिंग | āis kūliṅg | 源 4：ICE-cooling care mode |
| cooling temperature | कूलिंग तापमान | kūliṅg tāpmān | 8 °C / 10 °C / 5 °C |
| power adapter | पावर एडाप्टर | pāvar aḍāpṭar | en.json：12V / 4000mA |
| optical filter / UV-cut filter | ऑप्टिकल फ़िल्टर / UV-कट फ़िल्टर | auṭikal filṭar | |
| reflector cup | रिफ्लेक्टर कप | riflēkṭar kap | en.json `productDetail.euno.story` 提及 |
| attachment | अटैचमेंट | ataichmeṁt | 源 1、2：smart attachments |
| safety lock | सुरक्षा लॉक | surakṣā lōk | Hebe 机型 |
| digital display | डिजिटल डिस्प्ले | ḍijital disple | 也可「डिजिटल प्रदर्शन」 |
| protective glasses | सुरक्षा चश्मा | surakṣā caśmā | |

### 2.3 治疗与临床术语

| English | हिन्दी | 转写 | 用法备注 |
|---|---|---|---|
| treatment（美容语境） | सत्र | satr | 美容语境用 सत्र，**不用「उपचार」**（会变成医疗宣称，见 §4.14） |
| treatment（医疗语境） | उपचार | upchār | 仅当源文确为医疗处理 |
| session | सत्र | satr | UI 亦可「सेशन」；全站择一（见 §6） |
| patch test | पैच टेस्ट | pēch tēst | 源 5：先在最低档做 24 小时测试 |
| test patch | परीक्षण पैच | parīkṣaṇ pēch | 源 12：每疗程从 test patch 开始 |
| dermatologist | त्वचा विशेषज्ञ | tvacā viśeṣajña | 印度市场亦说「डर्मेटोलॉजिस्ट」 |
| consultation | परामर्श | parāmarśa | 源 11、12 |
| safe use | सुरक्षित उपयोग | surakṣit upyōg | |
| suitable skin tone range | उपयुक्त त्वचा रंग सीमा | upayukt tvacā raṅg sīmā | |
| results vary | परिणाम व्यक्ति के अनुसार भिन्न हो सकते हैं | pariṇām vyakti ke anusār bhinn ho sakte hāṁ | 固定免责声明句式 |
| side effect | दुष्प्रभाव | duṣprabhāv | 源 5 |
| skin irritation | त्वचा में जलन | tvacā meṁ jalan | |
| redness | लालिमा | lālimā | 与「जलन」区分 |
| ingrown hair | अंदर की ओर उगने वाले बाल | andar kī or ug nē wālē bāl | 源 8、11 |
| hirsutism | अतिविक्त रोमता | ativikta romtā | 源 11 |
| cosmetic dermatology | सौंदर्य त्वचा-चिकित्सा | saundarya tvacā-cikitsā | 源 13：属美容皮肤科，非疾病治疗 |
| Intense Pulsed Light | तीव्र स्पंदित प्रकाश | tīvra spandita prakāś | 全称仅在解释句出现；产品名一律 IPL |
| laser | लेज़र | lejar | |
| diode laser | डायोड लेज़र | dāyōḍ lejar | |
| electrolysis | इलेक्ट्रोलिसिस | ilekṭrolisis | 源 12 |
| not intended to diagnose, treat, cure or prevent any disease | इसका उद्देश्य किसी भी रोग का निदान, उपचार, उपशमन या रोकथाम नहीं है | — | LED 面罩免责声明（en.json `led-therapy-mask-001a.description`）须完整保留 |

### 2.4 肤色与安全术语

| English | हिन्दी | 转写 | 用法备注 |
|---|---|---|---|
| skin tone | त्वचा का रंग | tvacā kā raṅg | 全站统一；不混用「त्वचा टोन」 |
| skin type | त्वचा का प्रकार | tvacā kā prakār | |
| Fitzpatrick scale | फिट्जपैट्रिक त्वचा प्रकार-मापदंड | fitjapatrik tvacā prakār-māpadand | 源 5、7、12 |
| light to medium skin tone | हल्की से मध्यम त्वचा | halkī se madhyam tvacā | 源 5 |
| dark skin tone | गहरी त्वचा | gahrī tvacā | |
| dark hair | गहरे बाल | gahre bāl | |
| suitable / not suitable | उपयुक्त / अनुपयुक्त | upayukt / anupayukt | 源 7 适配表列名 |
| fair to wheatish skin | गोरा से गेहुँआ त्वचा | gorā se gehūṁā tvacā | ⚠ 源 3 原句直译，母语审校时确认是否保留肤色词（见 §6） |
| pregnancy / breastfeeding | गर्भवती / स्तनपान कराने वाली | garbavatī / stanpān karānē wālī | 安全禁忌表述 |
| contraindication | निषेध | niṣedh | |
| overheating | अतिगरम | atigaram | |
| flammable | ज्वलनशील | jvalanśīl | |
| electrical shock | बिजली का झटका | bijlī kā jhaṭkā | |
| safe and comfortable | सुरक्षित और आरामदायक | surakṣit aur āramdāyak | |

### 2.5 商务与贸易术语

| English | हिन्दी | 转写 | 用法备注 |
|---|---|---|---|
| OEM (Original Equipment Manufacturing) | OEM（मूल उपकरण निर्माण） | — | **OEM/ODM 保留拉丁**（§1.1 铁律 3）；括号内印地语仅首次出现 |
| ODM | ODM（डिज़ाइन निर्माण） | — | |
| private label | प्राइवेट लेबल（अपने ब्रांड का नाम） | — | ⚠ 备选「अपने ब्रांड नाम से बने उत्पाद」（见 §6） |
| white label | व्हाइट लेबल | — | |
| MOQ | MOQ（न्यूनतम ऑर्डर मात्रा） | — | 保留拉丁；en.json「MOQ from 500 units」→「500 यूनिट्स से MOQ」 |
| wholesale | थोक | thōk | |
| distributor | वितरक | vitrak | |
| lead time | लीड टाइम（उत्पादन अवधि） | — | 印度制造业通用拉丁借词；首次出现加括号释义 |
| sampling / sample | सैंपल / नमूना | — | 服务名保留「सैंपल」 |
| quotation / quote | कोटेशन（मूल्य प्रस्ताव） | — | Get a Quote → 「कोटेशन लें」 |
| tooling / mould | टूलिंग / मोल्ड | — | |
| prototype | प्रोटोटाइप | — | |
| pilot production run | पायलट उत्पादन | — | en.json「pilot-order options」 |
| unit price band | इकाई मूल्य सीमा | — | |
| volume tier | मात्रा स्तर | — | |
| deposit | जमा राशि | — | |
| payment terms | भुगतान शर्तें | — | |
| T/T（telegraphic transfer） | T/T（टी/टी） | — | 保留拉丁缩写 |
| L/C（letter of credit） | L/C（एल/सी） | — | |
| FOB / CIF / DDP | FOB / CIF / DDP | — | 国际贸易术语，保留拉丁 |
| proforma invoice | प्रोफ़ॉर्मा इनवॉइस | — | |
| certificate of origin | मूल प्रमाणपत्र | — | 印地语官方词来自 BIS（源 9） |
| packing list | पैकिंग सूची | — | |
| bill of lading | बिल ऑफ़ लेडिंग | — | |
| warranty | वारंटी | vāraṇṭī | en.json：12-month warranty |
| NDA | NDA（गोपनीयता समझौता） | — | |
| factory | कारखाना | kārxānā | en.json：Shenzhen factory |
| production capacity | उत्पादन क्षमता | utpādan kṣamatā | |
| audit | ऑडिट（निरीक्षण） | — | IPL audit → 「IPL ऑडिट」 |
| compliance | अनुपालन | anupālan | BIS 官方对应为「अनुरूपता」（源 9、10），择一全站统一（见 §6） |
| dropshipping | ड्रॉपशिपिंग | — | 保留拉丁借词 |
| DDP shipping cost | DDP शिपिंग लागत | — | |

### 2.6 法规与认证术语

| English | हिन्दी | 转写 | 用法备注 |
|---|---|---|---|
| FDA 510(k) clearance | FDA 510(k) क्लियरेंस | — | **最高风险项**。禁写「FDA अनुमोदित」「FDA से स्वीकृत」 |
| FDA 510(k)-cleared | FDA 510(k) क्लियर किया गया | — | 谓语形态仍用 clearance 词族 |
| FDA approval | FDA अनुमति | — | 仅在确有 approval 时使用（本项目无） |
| CE marking / CE marked | CE अंकन / CE अंकित | — | 「अंकन」取自 BIS 印地语页（源 10） |
| CE certification | CE प्रमाणन | — | |
| MDSAP | MDSAP（चिकित्सा उपकरण एकल लेखा कार्यक्रम） | — | |
| ISO 13485 | ISO 13485（चिकित्सा उपकरण गुणवत्ता प्रबंधन प्रणाली） | — | |
| medical device | चिकित्सा उपकरण | — | **仅当源文确为 medical device**；化妆品级 IPL 设备不得擅自升级为「चिकित्सा उपकरण」 |
| medical device quality management system | चिकित्सा उपकरण गुणवत्ता प्रबंधन प्रणाली | — | |
| conformity assessment | अनुरूपता मूल्यांकन | — | BIS 官方印地语（源 9） |
| product certification | उत्पाद प्रमाणन | — | BIS 官方印地语（源 9、10） |
| compulsory certification | अनिवार्य प्रमाणन | — | BIS 官方印地语（源 10） |
| standard | मानक | mānak | BIS 官方印地语（源 9） |
| importer | आयातक | āyātak | BIS 官方印地语（源 9） |
| test facilities | परीक्षण सुविधाएँ | parīkṣaṇ suvidhāyeṁ | BIS 官方印地语（源 9） |
| import licence | आयात लाइसेंस | — | 印度市场相关；背景依据为 CDSCO 规则（CDSCO 官网本轮未抓取成功，见 §1.2） |
| declaration of conformity | अनुरूपता की घोषणा | — | ⚠ 母语审校确认（见 §6） |
| IEC | IEC | — | 保留拉丁 |
| RoHS | RoHS | — | 保留拉丁 |
| TGA | TGA | — | 保留拉丁 |
| GPSR | GPSR | — | 保留拉丁 |
| COA（certificate of analysis） | विश्लेषण प्रमाणपत्र | — | en.json 中未见，若新增按此 |
| adverse event | प्रतिकूल घटना | — | 印度临床 / 药理语境标准词 |
| risk class（Class A–D） | जोखिम वर्ग（वर्ग A–D） | — | 印度医疗器械分级语境（背景说明） |

### 2.7 计量单位与数字格式

| English | हिन्दी | 转写 | 用法备注 |
|---|---|---|---|
| J/cm² | J/cm²（जूल प्रति वर्ग सेंटीमीटर） | — | 单位符号保留拉丁；数字与单位间留空格 |
| J | जूल | jūl | |
| nm | nm（नैनोमीटर） | — | |
| ms | ms（मिलीसेकंड） | — | |
| cm² | cm²（वर्ग सेंटीमीटर） | — | |
| W | W（वाट） | — | |
| °C | °C（डिग्री सेल्सियस） | — | 数字与 °C 间留空格 |
| V / mA | V / mA | — | |
| percent | प्रतिशत / % | — | % 前不留空格（与英语一致） |
| unit（件） | यूनिट | yūṇiṭ | 500 यूनिट्स |
| Indian digit grouping | 1,00,000（12,34,567） | — | **印度 2-2-3 分组**。实测 `Intl.NumberFormat('hi-IN').format(100000)` 输出 `1,00,000`；源 3 印地亚电商实例：9,99,999 / 10,00,000 Flashes |

### 2.8 必须保留拉丁字母、不翻译的词（§1.1 铁律 3）

**品牌 / 产品名（保留原样，含大小写）**
iShine、Lumi、Lumi 2、Venus、Hestia、Alpha、Emerald、Euno、Themis、Hebe、Helix、Eirene、Golden Luxury、RoseSkinCo、Costco、KU2 Cosmetics、Kenzzi、HappySkinCo、LuxSkin、MandySkin、SKN001、SKN002、SKN005、SKN006、Shenzhen。

**缩写（保留原样）**
IPL、OEM、ODM、MOQ、FDA、CE、MDSAP、ISO 13485、IEC、RoHS、GPSR、TGA、NDA、FOB、CIF、DDP、T/T、L/C、FWHM、LED、SMD、SKU、COA、B2B。

**规则**
- 上述词**首次出现**可加印地语释义括号（如 `MOQ（न्यूनतम ऑर्डर मात्रा）`），**后续出现一律只写拉丁形式**。
- `IPL` **不写** `आईपीएल`；`FDA` / `CE` / `ISO` 不音译。
- 数字型号（K222537、SKN001、999,999）保持拉丁数字。
- 禁止把这些词音译成天城文（`सीई मार्किंग`、`एफडीए`）；BIS 官方印地语页自身也保留拉丁缩写（源 9、10）。

---

## 三、印地语语言风格规范（B2B 出口制造站）

### 3.1 语域与敬语

- **全站统一正式体**：称客户为 **आप / आपके / आपकी कंपनी**。禁用 तुम / तुम्हारा（仅见于读者口语，见 §1.3）。
- 与其他语言站点一致（de 用 Sie、tr 用 siz、id 用 Anda），印地语选 **आप**（正式、不过度亲昵），符合 B2B 出口语境。
- **命令式**：祈使句统一以 आप 为主语或省略主语，例如「कोटेशन लें」「हमारा सैंपल बुक करें」「डाउनलोड करें」。不写「करो」「लेना」（亲近式）。
- **敬语后缀**：`सर` / `मैडम` 只在商务信函与联系页使用；UI 标题不使用 `जी` 后缀。医生称 `डॉ.` 保留拉丁缩写。
- **复合后置词（postposition）后的动词一律用斜格**，这是印地语最常见的机翻错误（见 §4.4）。
- 长句可接受（印地语用 कि / जबकि / हालांकि 串联从句），但每句只放一个从句；英文多层定语从句必须拆句。

### 3.2 句长与句式

- 英文原句若含「that scale」「can be」「in order to」式的冗余结构，印地语**不得直译**，须改写（沿用 es/ja/de 已确立的纠偏原则）：
  - 「Designing & developing IPL device that scale」→「बड़े पैमाने पर फैलने वाले IPL डिवाइस को डिज़ाइन और विकसित करना」（不可写「स्केल करने वाले डिवाइस」）。
  - 「solutions」→「सेवाएँ / सम्पूर्ण समाधान」，不堆砌抽象梵语名词（见 §3.6）。
- 每个产品特性一句话；列表项用短句，不用分号串联。
- 问句（FAQ）用印地语问句式 `क्या … ?` / `कैसे … ?` / `कब तक … ?`；FAQ 标题保持疑问句，不写成陈述式。

### 3.3 标点规范

| 项目 | 规则 | 示例 |
|---|---|---|
| 句号 | 正文句末用 **danda `।`**；标题、按钮、标签、表格单元格**不加句末标点** | `आपके लिए उपलब्ध है।` |
| 引号 | 用弯引号 **“ ”**（同 ar 规范）；不用直引号 | `“हेयर रिमूवल”` |
| 括号 | 半角圆括号 `()`，内容为拉丁或印地语均可 | `MOQ（न्यूनतम ऑर्डर मात्रा）` |
| 破折号 | 用 em dash `—`，两侧留空格 | `स्थायी बाल कम करना — कोई दावा नहीं` |
| 省略号 | 用 `…`（单字符） | |
| 逗号 | 标准逗号；印地语从句引导词前加逗号 | `बाल कम करना, जो कि …` |
| 列表分隔 | 印地语用 `、` 或逗号均可，建议 `、` | `5 सेटिंग्स, 3.3 cm², क्वार्ट्ज लैंप` |
| 连字符 | 复合定语用连字符 | `बाल-हटाने`、`उपचार-क्षेत्र`、`स्किन-टोन` |
| HTML 标签 | `<b>`、`<br>` 等保留原样，只翻译标签内部文本 | |

### 3.4 数字、日期、货币（hi-IN 实测输出）

| 项目 | 规则 | 实测 / 实例 |
|---|---|---|
| 数字系统 | 一律**拉丁（西方）阿拉伯数字**；规格与价格禁用天城文数字（०१२३） | 999,999 flashes → 9,99,999 फ्लैश |
| 千位分组 | **印度 2-2-3 分组**（lakh / crore 制） | `Intl.NumberFormat('hi-IN').format(100000)` → `1,00,000`；`format(1234567)` → `12,34,567` |
| lakh / crore | 散文与营销文案可用 `एक लाख` / `दस लाख`；规格表用数字分组 | 500 यूनिट्स |
| 小数点 | 句点 `.` | 1,899.00 |
| 货币符号 | **₹ INR**，符号前不加空格 | `Intl.NumberFormat('hi-IN',{style:'currency',currency:'INR'}).format(1899)` → `₹1,899.00` |
| 出口报价币种 | 站点报价基准为 **FOB Shenzhen / USD**（见 en.json `servicesPage` 与全站定价规则）。**hi 的展示币种须由定价表决定**，不得自行换算汇率 | ⚠ 见 §6 |
| 日期（UI） | **DD/MM/YYYY**（印度习惯），例 `18/08/2026` | |
| 日期（长格式） | `18 अगस्त 2026` | `Intl.DateTimeFormat('hi-IN',{dateStyle:'long'})` → `17 अगस्त 2026`（Intl 中月份缩写形为 `अग॰`，**UI 须用完整月份名**） |
| 时间 | 24 小时制 + IST | 14:30 IST |
| 温度 | `8 °C`（数字与 °C 间空格） | |
| 百分比 | `10%`（% 前不留空格） | |

### 3.5 单位与间距

- 数值与单位之间留**一个半角空格**：`5 J/cm²`、`25 °C`、`999,999 फ्लैश`。
- `cm²` 保留 Unicode 上标 ²；`J/cm²` 斜杠两侧**不留空格**。
- `°C`、`nm`、`ms`、`W`、`V`、`mA` 一律拉丁符号，不音译。
- 印地语单位词（जूल、वाट）只放**括号内首次释义**，正文用符号。

### 3.6 拉丁文保留与「梵语化」克制

- **保留拉丁**：品牌、缩写、贸易术语（§2.8）、印度市场已成型的借词（ड्रॉपशिपिंग、सैंपल、कोटेशन、ऑडिट、लीड टाइम、व्हाइट लेबल）。
- **梵语化克制**：印地语商业文案不是梵语学术语。避免 `उपभोक्ता`（consumer）、`अनुकूलन`（optimization）、`सुविधा-प्रदान`（facilitate）、`कार्यान्वयन-सक्षमता`（implementation capability）这类长复合词；改用 `ग्राहक`、`बेहतर बनाना`、`आसान बनाना`。
- 官方监管术语（मानक、प्रमाणन、अनुरूपता、आयातक、प्रतिकूल घटना）**例外**：这些是政府 / 标准机构用词，必须照用（BIS 印地语页为准，源 9、10）。

### 3.7 合规措辞（硬约束）

| 英文源 | 允许的印地语 | 禁止 |
|---|---|---|
| FDA 510(k) clearance | FDA 510(k) क्लियरेंस / FDA 510(k) क्लियर किया गया | FDA अनुमोदित、FDA से स्वीकृत、FDA द्वारा अनुमति |
| CE marked / CE marking | CE अंकित / CE अंकन | CE अनुमोदित、CE प्रमाणित（除非源文是 certification） |
| permanent hair reduction | स्थायी बाल कम करना | स्थायी बाल हटाना（源 13 明示 CDSCO / USFDA 用 reduction） |
| at-home IPL | घरेलू उपयोग के लिए IPL | 写成「चिकित्सा उपचार」 |
| 美容设备免责声明 | 「चिकित्सा उपयोग हेतु नहीं」整句保留 | 删减或弱化 |

依据仓库既有决策（2026-10-21「标准符合性主张必须有证据」）：任何「compliant / certified / approved」类表述必须能追溯到 en.json 原文或手上的证据文件；**不能追溯的句子应删除，而不是软化**。

### 3.8 印地语 + 拉丁混排

- 天城文与拉丁之间保留**一个空格**：`IPL डिवाइस`、`FDA 510(k) क्लियरेंस`。
- 不拆开拉丁缩写 / 型号：`510(k)`、`ISO 13485`、`K222537` 内部不加空格。
- 标点归属：句末 danda 跟在**最后一个天城文词**后；纯拉丁句子仍用英文句点 `.`。
- Devanagari 与 Latin 混排时**不要**用 ZWNJ / ZWJ 拆拉丁词。

### 3.9 标题与元数据长度

- 天城文字形比拉丁宽，同一屏可容字符数约为英文的 **55%–65%**。
- 建议：`<title>` ≤ 50 个天城文字符，meta description ≤ 120 个字符；按钮 / 标签 ≤ 20 字符。
- 375px 窄屏须复测横向溢出（沿用全站既有浏览器测试流程）。

---

## 四、机翻陷阱（印地语特有）

1. **device → मशीन（错）**。印度消费市场口语确实说「IPL मशीन」「ब्यूटी पार्लर मशीन」（源 3、6 可见），但那是家用 / 沙龙零售语；本站是出口 B2B 平台语域，「मशीन」会把高端定制平台降级为「机器」。**统一用 डिवाइस**；「उपकरण」仅用于法规语境的 medical device → चिकित्सा उपकरण。
2. **FDA approved 幻觉**。机翻常把 510(k) clearance 渲成「FDA अनुमोदित」「FDA से स्वीकृत」。法律上 clearance ≠ approval，且本项目无任何 approval。**必须写 क्लियरेंस**。
3. **合规动词错译**。「compliant → अनुपालित」尚可，但「certified → प्रमाणित」在 CE 语境下会把 marking 与 certification 混为一谈（源文区分两者）；「marked → अंकित」（BIS 官方用词，源 10）。口语动词如「meets → पूरा करता है」在 B2B 页面不可接受。
4. **半形 / 全形（समान vs समाने）**。印地语动词在后置词（में、से、के लिए）之后必须用斜格：`समाने में`、`से समान`；只有作主句谓语时才用 `समान`。机翻常全站写「समान」，形成语法错误。**同类还有：बनाना → बनाने में、जाना → जाने में、सकना → सकने में**。
5. **मात्रा / हलन्त 错误**。常见：नुक़्ता 丢失（`ज़्यादा`→`ज्यादा`、`क्वार्ट्ज़`→`क्वार्टज`、`फ़िल्टर`→`फिल्टर`）、संयुक्त व्यंजन 拆分错误（`श्वेत` 写成 `स्वेत`）、ह्रस्व / दीर्घ 混写（`कृ` vs `क्र`）、`ड़` / `ढ` 混写、`ऋ` 误写为 `उ`。审校时用字形对照表逐条过。
6. **阳性 / 阴性错配**。`डिवाइस` 阳性、`मशीन` 阴性、`लैंप` 阳性、`त्वचा` 阴性、`ऊर्जा` 阴性、`बाल` 阳性复数、`रोमकूप` 阳性。形容词与数词须同步：`नया डिवाइस` ✅ / `नया मशीन` ❌（应为 `नई मशीन`）、`एक लैंप` / `दो लैंप`。
7. **敬语漂移**。同一页面混用 आप / तुम / आप लोग / आप लोगों；或祈使句混入亲近式「करो」「लेना」；或 `आपका` 与 `आपकी` 混用不一致。
8. **过度梵语化 / 抽象名词堆砌**。`समाधान`、`क्षमता`、`कार्यान्वयन`、`अनुकूलन`、`सुविधा` 连续出现，读起来像政府文件而不是工厂报价。印度 B2B 读者更接受 `सेवा`、`बेहतर बनाना`、`पैकेज`、`डिलीवरी` 这类词。
9. **印度数字分组错误**。把 9,99,999 写成 999,999（西方分组），会让印度买家把它读成「九十九万九千九百九十九」以外的值，或直接怀疑数据错误。**印地语页面一律 2-2-3 分组**（Intl 实测确认）。
10. **句末标点混用**。天城文句子用 `.` 结尾，或在标题 / 按钮后加 `।`。
11. **skin → चमड़ा**。`चमड़ा` = 动物皮革；人体皮肤必须 `त्वचा`。机翻在「skin rejuvenation」一类搭配上偶发误译。
12. **fluence → प्रवाह / प्रवाह-दर**。`प्रवाह` 是流体流量；光能量密度应为 `ऊर्जा घनत्व`（源 7 用 energy density）。
13. **treatment window 直译**。`उपचार खिड़की` 是字面对译，母语读者不这样说；改 `उपचार क्षेत्र`（源 5 语境：treatment area）。
14. **把美容 IPL 升格为医疗**。`उपचार`（医疗处理）、`चिकित्सा उपकरण`、`थेरेपी` 会把化妆品级家用 IPL 描述成医疗器械，触发合规风险（印度语境参考源 13：属 cosmetic dermatology）。**美容语境统一用 सत्र / केयर**。

---

## 五、复核流程（Review Procedure）

### 5.1 结构与占位符（机器可查）

1. `messages/hi.json` 叶子数 = `messages/en.json` 叶子数（当前 6289），**0 缺失 / 0 多余**；键路径逐一对应。
2. 占位符 100% 原样保留：`{companyName}` `{productName}` `{count}` `{name}` `{title}` `{total}` `{shown}` `{index}` `{firstQty}` `{lastQty}` `{lastPrice}` `%s` `%d`。
3. 英文源为 `[TODO]` 的叶子，印地语保留 `[TODO]`；英文源非 `[TODO]` 的不得留 `[TODO]`。
4. `develo*` 开发段**与其它语种一致地本地化**：22 个现行语种里 **21 个都译**（ar/cs/el/es/fa/fr/he/id/it/ja/ko/nl/pl/pt-BR/pt-PT/ro/ru/th/tr/vi），**只有 `de` 保留英文正文**；而 `de` 那 1,042 个 `develo*` 叶子里的 20 处差异全是合规串（FDA Clearance / CE / ISO 13485 / MDSAP / 510(k) K222537），是被合规守卫强制译出来的，不是「整段保留英文」的惯例。旁证：`astro/scripts/locale-forbidden.json` 为**每个**语种都登记了 `develoCore.clone.quality.item3.title` / `item4.desc`，说明这段本来就按「逐语种本地化」管理。

### 5.2 术语核对（对照本文件 §2）

5. 逐条核对 §2.1–§2.7 的目标译法；出现表中未登记的同义译法即判为待议。
6. 禁用变体扫描（应全部为 0）：`मशीन`（作产品名时）、`चमड़ा`、`आईपीएल`、`उपचार खिड़की`、`प्रवाह`（作 fluence 时）、`समान`（后置词之后）、`स्थायी बाल हटाना`、`FDA अनुमोदित`、`FDA से स्वीकृत`。
7. 拉丁保留检查：§2.8 的品牌与缩写未被音译；`IPL` 未被写成 `आईपीएल`；两者不混用。
8. 英文残留扫描：英文正文不得出现 device / brand / solution / partner / manufacturer 等功能词（同形词白名单按既有 `scan_<lang>_body.cjs` 机制扩充）。

### 5.3 合规核对（逐条人工）

9. 凡出现 FDA / CE / ISO / MDSAP / `compliant` / `certified` 的句子，比对 §3.7 表；出现 approval 类措辞立即驳回。
10. 核对 permanent hair reduction 全部译为「स्थायी बाल कम करना」，无「हटाना」。
11. LED 面罩的「不用于诊断 / 治疗 / 治愈 / 预防任何疾病」免责声明在印地语版**逐字保留**，不得意译弱化。
12. 核对 en.json 中每个带数字 / 单位 / 型号的字符串（`productDetail.*.specs.*`）在印地语版数值未被改动。

### 5.4 格式核对

13. 数字分组：所有 ≥ 1,00,000 的数字按 2-2-3 呈现（建议用 `Intl.NumberFormat('hi-IN')` 自动生成，勿手写）。
14. 日期格式 DD/MM/YYYY；长日期用完整月份名（不用 `अग॰` 缩写）。
15. 货币符号 `₹` 前无空格；`%` 前无空格；数值与单位间一个空格；句末 danda；引号用弯引号。
16. 混排空格：天城文与拉丁之间恰好一个空格；`510(k)`、`ISO 13485` 内部无空格。

### 5.5 展示宽度

17. title ≤ 50 天城文字符、meta description ≤ 120 字符；按钮 / 标签 ≤ 20 字符。
18. 375px 视口无横向溢出（Devanagari 组合字形易溢出，须实测，不做估算）。

### 5.6 母语审校

19. 至少 1 名印度母语审校者逐条复核术语表与 §6 未决项；对 §2 中标 ⚠ 的条目出最终结论。
20. 抽样复核比例 ≥ 10%，覆盖 homepage / servicesPage / productDetail 三组。

### 5.7 集成与回归

21. `LANGUAGE_CONFIG` 中 `hi` 置 `enabled: true` 必须与 `messages/hi.json`、国旗 CSS 规则（`FLAG_CCS`）、守卫列表、基线重测**同批提交**（现有 `i18n.ts` 注释已明示此约束）。
22. `REGION_CONFIG` 增补建议（目前不存在，需与主线确认）：

    ```ts
    hi: { locale: "hi-IN", timeZone: "Asia/Kolkata", calendar: "gregory", numberingSystem: "latn", currency: "INR" },
    ```

23. `payment-solutions.ts` 的 `PRIMARY_BY_LOCALE` 增补建议：`hi: ['india', 'global']`（INR / NEFT-IMPS-RTGS + SWIFT T/T；该文件已存在 `india` 行）。
24. 构建门槛：`cd astro; npm run build` → `✅ all checks passed`，页面数与当前基线一致（新增 /hi/ 路由后按新增页数增量核对）。

---

## 六、未决问题（需母语审校 / 业主确认）

1. **private label 的最终译法**：推荐「प्राइवेट लेबल（अपने ब्रांड का नाम）」，备选「अपने ब्रांड नाम से बने उत्पाद」。前者贴合印度 B2B 买家词汇，后者更「纯印地语」。**需母语审校拍板。**
2. **device → डिवाइस 是否最终定案**：推荐 डिवाइस（家用 / 沙龙零售语用 मशीन，见 §4.1），但需确认目标读者是否为印度本土买家——若为纯出口受众，「उपकरण」可能更中性。
3. **session：सत्र 还是 सेशन**：本文件推荐 सत्र（正式），但美业语境中 सेशन 更常见。需全站二选一。
4. **treatment window 的最终译法**：推荐 उपचार क्षेत्र，但会与 treatment area 同形；是否用「उपचार क्षेत्र (treatment window)」保留区分，需确认。
5. **compliance：अनुपालन 还是 अनुरूपता**：BIS 官方印地语用 अनुरूपता（conformity），अनुपालन 是日常印度商业与法律用语。§2.5 与 §2.6 目前分别使用二者，建议统一，需拍板。
6. **「fair to wheatish skin」这类肤色描述词**：直译为「गोरा से गेहुँआ त्वचा」在印地语中带社会语义，可能引发敏感性讨论。建议改为肤色分型描述（Fitzpatrick III–IV 等）。**需合规 + 母语双审。**
7. **cosmetology 与 medical 的边界**：印地语官网哪些段落可以提「उपचार」/「चिकित्सा」，哪些必须留在「सत्र / केयर / सौंदर्य」——需按 en.json 逐段划线，而非整页一刀切。
8. **declaration of conformity 的印地语**：推荐「अनुरूपता की घोषणा」，但印度并无印地语版欧盟术语官方译本，属自拟，需母语审校。
9. **hi 站点的目标市场与币种**：是面向印度本土买家（则 INR + NEFT / IMPS / RTGS + COD 语境成立），还是面向印地语读者的出口询盘（则应保持 USD / FOB 与 SWIFT T/T）？**这决定 §3.4 的货币规则与 `REGION_CONFIG.currency`，必须由业主拍板**（`plans/currency-pricing-table.md` 在两个 checkout 中均未找到，定价基准无从核对）。
10. **规格表标签是否允许保留英文**：如 Pulse duration (FWHM)、Skin tone sensor 是否全译。推荐全译 + 首见括注拉丁原词，但需确认规格表在 B2B 场景下的可读性。
11. **天城文数字**：确认是否在任何场景允许（建议仅禁用，不设例外）。
12. **印地语 SEO meta 与 title 长度上限**：§3.9 的 50 / 120 是按天城文字形宽度估算的保守值，需在真实 SERP 上复核。

---

## 七、附：本次抽取的英文术语语料统计（供分批翻译排期）

| 语料范围 | 条数 | 说明 |
|---|---|---|
| en.json 全部叶子 | 6289 | 28 顶层 key |
| 本文件关注的 8 个 key 组（homepage / servicesPage / productDetail / nav / common / aboutPages / productsPage / componentsLamp） | 3164 | 术语密度最高，建议第一批翻译 |
| 其中命中「设备 / 合规 / 贸易 / 法规 / 单位」关键词的子集 | 923 | 用于 §2 术语表的反查基线 |

> 翻译排期建议：先 §2 术语表定稿 → 再按 key 组分批（productDetail → servicesPage → homepage → aboutPages → 其余）→ 每批跑 §5.1–5.4 机器检查 → 最后母语抽审。

---

*本文件基于 14 个实抓成功的印度市场 / 监管 / 诊所页面（见 §1.1）与印地语格式实测（`Intl` hi-IN）整理，作为 hi-IN 语言包翻译工作的规范依据；不含任何未抓取页面的引用。*