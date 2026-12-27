// 页面级 <title> 覆盖表 —— 标题棘轮专项（2026-12-27）
//
// 背景：这些页面的 <title> 原本直接取自**共享文案**（导航标签、mega 菜单卡片标题、
// 页脚链接文案）。共享文案天生短，达不到全站 50–60 的目标区间；若把共享文案本身
// 改写成长句，导航菜单 / mega 卡片 / 页脚都会被撑坏。
//
// 做法：共享文案一个字都不动，页面 <title> 改走独立的 pageTitle.* 键
//（astro/messages/<locale>.json，每个语种一套译文）。BaseLayout 在把 title 交给
// SeoHead 之前查这张表：命中就用 pageTitle.* 的值，没命中就原样传递 —— 行为完全不变。
//
// 键的格式 = src/lib/locale.ts 里 stripLocalePrefix() 的返回值：带前导斜杠的站内路径
//（根路径是 "/"）。这里若写成不带斜杠，PAGE_TITLE_KEYS[path] 恒为 undefined，
// 覆盖机制会静默失效 —— 2026-12-27 实测踩过这个坑。
//
// 新增页面时：先确认该页标题是否与共享文案共用同一个键；共用就加进这张表，
// 并在 23 个 messages 文件里补 pageTitle.<slug>（各语种都要有，守卫会查键位齐平）。
export const PAGE_TITLE_KEYS: Record<string, string> = {
  "/": "pageTitle.home",
  "/about": "pageTitle.about",
  "/about/brand-story": "pageTitle.about-brand-story",
  "/about/company-profile": "pageTitle.about-company-profile",
  "/about/manufacturing-capabilities": "pageTitle.about-manufacturing-capabilities",
  "/about/quality-control": "pageTitle.about-quality-control",
  "/careers": "pageTitle.careers",
  "/catalogue": "pageTitle.catalogue",
  "/clients": "pageTitle.clients",
  "/components": "pageTitle.components",
  "/components/cooling-system": "pageTitle.components-cooling-system",
  "/components/lamp-cartridges": "pageTitle.components-lamp-cartridges",
  "/components/optical-filters": "pageTitle.components-optical-filters",
  "/components/power-supply": "pageTitle.components-power-supply",
  "/contact": "pageTitle.contact",
  "/faq": "pageTitle.faq",
  "/meet-the-team": "pageTitle.meet-the-team",
  "/privacy-policy": "pageTitle.privacy-policy",
  "/products": "pageTitle.products",
  "/return-policy": "pageTitle.return-policy",
  "/services": "pageTitle.services",
  "/services/box-custom": "pageTitle.services-box-custom",
  "/services/dropshipping": "pageTitle.services-dropshipping",
  "/services/find-a-technology-partner": "pageTitle.services-find-a-technology-partner",
  "/services/logo-printing": "pageTitle.services-logo-printing",
  "/services/maintain-or-fix-ipl-project": "pageTitle.services-maintain-or-fix-ipl-project",
  "/services/oem-odm": "pageTitle.services-oem-odm",
  "/services/packaging-logistics": "pageTitle.services-packaging-logistics",
  "/services/private-label": "pageTitle.services-private-label",
  "/services/product-design": "pageTitle.services-product-design",
  "/services/production-assembly": "pageTitle.services-production-assembly",
};
