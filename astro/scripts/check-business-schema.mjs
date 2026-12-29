#!/usr/bin/env node
/**
 * check-business-schema.mjs — 面向 B2B 采购 Agent 的 Schema.org 业务守卫（构建后）
 *
 * 守护：
 *  - 15 个英文产品页各恰好 1 个 Product；无零售 Offer、price、priceCurrency、award；
 *    name 与页面可见产品名一致，model 只在契约公开 platform_code 非空时出现（8 个，含 SKN005/SKN010）；
 *    additionalProperty 无空值/占位符；BreadcrumbList 最后一项与 Product.name 一致；
 *  - Organization 采用 PR #189 工商主体全称 + @id 统一，标识符齐全；
 *  - JSON-LD 内无退役型号名 Golden；
 *  - About/Contact/Return/FAQ/服务/案例/目录核心页类型与面包屑齐全。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASTRO = join(HERE, '..');
const DIST = join(ASTRO, 'dist');
const contract = JSON.parse(readFileSync(join(ASTRO, 'src', 'data', 'agent-contract.json'), 'utf8'));
const enProductDetail = JSON.parse(readFileSync(join(ASTRO, 'messages', 'en.json'), 'utf8')).productDetail;

const problems = [];
const BAD_VALUES = new Set(['', 'null', 'undefined', 'none', 'n/a', '[object object]', 'nan']);

function readJsonLd(relHtml) {
  const candidates = [join(DIST, relHtml), join(DIST, relHtml.replace(/\.html$/, '/index.html'))];
  const file = candidates.find((p) => existsSync(p));
  if (!file) {
    problems.push(`missing HTML file: ${relHtml}`);
    return [];
  }
  const html = readFileSync(file, 'utf8');
  const ldRaw = html.match(/<script[^>]+application\/ld\+json[\s\S]*?<\/script>/gi)?.join('') || '';
  // 退役型号名是大写专名 Golden / Golden Luxury：大小写敏感匹配专名，避免把颜色词
  // "Rose golden"（en.json 真实颜色规格）或图片资产小写文件名 golden-*.jpg 误判为型号泄漏。
  if (/Golden/.test(ldRaw)) {
    problems.push(`${relHtml}: retired model name "Golden" leaked inside JSON-LD`);
  }
  const out = [];
  for (const m of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const items = Array.isArray(parsed) ? parsed : (parsed['@graph'] || [parsed]);
      for (const item of items) if (item && typeof item === 'object') out.push(item);
    } catch (e) {
      problems.push(`${relHtml}: JSON-LD parse failed: ${e.message}`);
    }
  }
  return out;
}

const typesOf = (nodes, t) => nodes.filter((n) => n['@type'] === t || (Array.isArray(n['@type']) && n['@type'].includes(t)));

for (const prod of contract.products) {
  const slug = prod.slug;
  const expectedName = enProductDetail[slug]?.name || prod.name;
  const nodes = readJsonLd(`products/${slug}.html`);
  const ps = typesOf(nodes, 'Product');
  if (ps.length !== 1) {
    problems.push(`products/${slug}: expected 1 Product node, got ${ps.length}`);
    continue;
  }
  const p = ps[0];
  const url = `https://iplmanufacturer.com/products/${slug}`;
  if (p.url !== url) problems.push(`products/${slug}: Product.url mismatch (${p.url})`);
  if (p['@id'] !== `${url}#product`) problems.push(`products/${slug}: Product.@id mismatch (${p['@id']})`);
  if (p.name !== expectedName) problems.push(`products/${slug}: Product.name (${p.name}) does not match visible product name (${expectedName})`);
  for (const forbidden of ['offers', 'award', 'price', 'priceCurrency']) {
    if (forbidden in p) problems.push(`products/${slug}: forbidden Product.${forbidden} present`);
  }
  if (prod.platform_code) {
    if (p.model !== prod.platform_code) problems.push(`products/${slug}: expected model ${prod.platform_code}, got ${p.model}`);
  } else if ('model' in p) {
    problems.push(`products/${slug}: model present on product without public platform_code (${p.model})`);
  }
  if (!Array.isArray(p.additionalProperty) || p.additionalProperty.length === 0) {
    problems.push(`products/${slug}: Product.additionalProperty missing or empty`);
  } else {
    for (const pv of p.additionalProperty) {
      const val = String(pv?.value ?? '').trim().toLowerCase();
      if (BAD_VALUES.has(val)) problems.push(`products/${slug}: additionalProperty has empty/placeholder value for ${pv?.name}`);
    }
  }
  const bc = typesOf(nodes, 'BreadcrumbList')[0];
  const last = bc?.itemListElement?.[bc.itemListElement.length - 1];
  if (!bc || last?.name !== expectedName) {
    problems.push(`products/${slug}: BreadcrumbList last item should be ${expectedName}, got ${last?.name}`);
  }
  const org = typesOf(nodes, 'Organization')[0];
  if (org?.['@id'] !== 'https://iplmanufacturer.com/#organization' || org?.name !== 'Shenzhen iShine Technology Co., Ltd.') {
    problems.push(`products/${slug}: Organization @id/name not unified with entity baseline`);
  } else {
    const ids = (org.identifier || []).map((x) => String(x?.value || '')).join(',');
    for (const v of ['91440300MA5GW6335H', '620658743', '3021338880']) {
      if (!ids.includes(v)) problems.push(`products/${slug}: Organization.identifier missing ${v}`);
    }
  }
}

const expectedPages = [
  ['index.html', 'Organization', false],
  ['about.html', 'AboutPage', true],
  ['about/company-profile.html', 'AboutPage', true],
  ['about/brand-story.html', 'AboutPage', true],
  ['about/manufacturing-capabilities.html', 'AboutPage', true],
  ['about/quality-control.html', 'AboutPage', true],
  ['contact.html', 'ContactPage', true],
  ['return-policy.html', 'WebPage', true],
  ['faq.html', 'FAQPage', true],
  ['products.html', 'ItemList', true],
  ['services.html', 'CollectionPage', true],
  ['clients.html', 'CollectionPage', true],
  ['clients/roseskin-ipl.html', 'WebPage', true],
  ['clients/happyskinco-ipl.html', 'WebPage', true],
  ['clients/costco-canada-ipl.html', 'WebPage', true],
  ['clients/ku2-ipl.html', 'WebPage', true],
];
for (const file of readdirSync(join(ASTRO, 'src', 'pages', 'services'))) {
  if (!file.endsWith('.astro') || file === 'index.astro') continue;
  expectedPages.push([`services/${file.replace(/\.astro$/, '')}.html`, 'Service', true]);
}

const CATALOG_LOCALES = ['ar','cs','de','el','es','fa','fr','he','hi','id','it','ja','ko','nl','pl','pt-br','pt-pt','ro','ru','th','tr','vi'];
for (const loc of CATALOG_LOCALES) expectedPages.push([`${loc}/products.html`, 'ItemList', true]);

for (const [rel, type, needBc] of expectedPages) {
  const nodes = readJsonLd(rel);
  const found = typesOf(nodes, type);
  if (!found.length) problems.push(`${rel}: expected ${type} JSON-LD node missing`);
  if (needBc && !typesOf(nodes, 'BreadcrumbList').length) problems.push(`${rel}: expected BreadcrumbList JSON-LD node missing`);
  if (type === 'ItemList') {
    const il = found[0];
    if (il && il.numberOfItems !== (il.itemListElement || []).length) problems.push(`${rel}: ItemList.numberOfItems mismatch`);
  }
}

if (problems.length) {
  console.error(`[business-schema] ✗ ${problems.length} issue(s):`);
  for (const p of problems.slice(0, 60)) console.error('   · ' + p);
  process.exit(1);
}
console.log('[business-schema] ✓ 15 个产品页无零售 Offer/价格/award 残留，公开 model 编码（含 SKN005/SKN010）准确、无 Golden 旧名，核心商业页类型与面包屑齐全');
