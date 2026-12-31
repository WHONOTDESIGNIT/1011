#!/usr/bin/env node
/**
 * check-supplier-json.mjs — supplier.json 与产品页 / llms.txt / JSON-LD 的一致性守卫
 *
 * 背景（2026-12-29）：为了让第三方 B2B 目录的 AI Agent 一次读到就能拿到完整档案，
 * 新增 astro/public/supplier.json —— 主体标识、订单阶梯、付款方式、保修与交付条款、
 * 各型号规格，全部放在一个 JSON 对象里，供目录爬虫与采购 Agent 直接消费。
 *
 * 这份 JSON 是**派生数据**：每个值都必须在站点里已有出处。守卫在构建时比对三处来源，
 * 任何不一致即中断构建：
 *   1. messages/en.json 的 productDetail —— 型号规格、样品/批量 MOQ、付款方式、保修条款
 *   2. public/llms.txt —— 主体标识符、付款方式、价格口径、第三方目录档案链接
 *   3. src/components/SeoHead.astro —— JSON-LD 里的主体名、标识符与 sameAs
 *
 * 用法：node scripts/check-supplier-json.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASTRO = join(HERE, '..');
const PROFILE_PATH = join(ASTRO, 'public', 'supplier.json');
const MSG_PATH = join(ASTRO, 'messages', 'en.json');
const LLMS_PATH = join(ASTRO, 'public', 'llms.txt');
const SEO_PATH = join(ASTRO, 'src', 'components', 'SeoHead.astro');

const problems = [];
const fail = (message) => problems.push(message);
const sameArray = (a, b) =>
  Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);

let profile;
try {
  profile = JSON.parse(readFileSync(PROFILE_PATH, 'utf8'));
} catch (e) {
  console.error('[supplier-json] 无法解析 supplier.json：' + e.message);
  process.exit(1);
}

const msg = JSON.parse(readFileSync(MSG_PATH, 'utf8'));
const llms = readFileSync(LLMS_PATH, 'utf8');
const seo = readFileSync(SEO_PATH, 'utf8');
const pd = msg.productDetail;
const afterPrefix = (s) => String(s).split(': ').slice(1).join(': ').trim();
const llmsHas = (needle) => llms.toLowerCase().includes(String(needle).toLowerCase());

// 1) 订单阶梯必须与产品页一致
const ladder = (profile.tradeTerms && profile.tradeTerms.orderLadder) || null;
if (!ladder) {
  fail('tradeTerms.orderLadder 缺失');
} else {
  if (ladder.sample !== afterPrefix(pd.sampleMoq)) {
    fail('orderLadder.sample「' + ladder.sample + '」≠ 产品页「' + pd.sampleMoq + '」');
  }
  if (ladder.productionMoq !== afterPrefix(pd.bulkMoqLabel)) {
    fail('orderLadder.productionMoq「' + ladder.productionMoq + '」≠ 产品页「' + pd.bulkMoqLabel + '」');
  }

  // 派生数据不得引入站点没有的数字：每一档的数值都要能在站点原文里找到出处。
  // 2026-12-31：旧值 pilotProductionFrom = "100 units" 在站点英文包里出现 0 次，
  // 与同文件 trialOrders.policy 的分级口径（1-99 / 100-300 / 301-499）自相矛盾。
  const moqSiteText = [
    pd.sampleMoq,
    pd.bulkMoqLabel,
    ((msg.servicesPage && msg.servicesPage.index && msg.servicesPage.index.faq &&
      msg.servicesPage.index.faq.items && msg.servicesPage.index.faq.items[0] &&
      msg.servicesPage.index.faq.items[0].answer) || ''),
  ].join(' ');
  for (const [k, v] of Object.entries(ladder)) {
    if (typeof v !== 'string' || !v.trim()) continue;
    if (!moqSiteText.includes(v)) {
      fail('orderLadder.' + k + '「' + v + '」在站点原文里没有出处（派生数据不得新增站点没有的门槛）');
    }
  }

  // 试单三档必须都在政策句里：少一档就等于把 1-99 那档抹掉
  const trialPolicy = ((profile.tradeTerms && profile.tradeTerms.trialOrders && profile.tradeTerms.trialOrders.policy) || '');
  for (const tier of ['1-99', '100-300', '301-499']) {
    if (!trialPolicy.includes(tier)) {
      fail('tradeTerms.trialOrders.policy 缺试单档位「' + tier + '」');
    }
  }
}

// 2) 付款方式必须与产品页完全一致（含顺序）
const methods = (profile.tradeTerms && profile.tradeTerms.paymentMethods) || [];
if (!sameArray(methods, pd.paymentMethods)) {
  fail('tradeTerms.paymentMethods 与产品页 productDetail.paymentMethods 不一致');
}

// 3) 保修条款必须与产品页文案一致
const warranty = (profile.tradeTerms && profile.tradeTerms.warranty) || '';
if (warranty !== pd.warrantyExtension) {
  fail('tradeTerms.warranty 与产品页 productDetail.warrantyExtension 不一致');
}

// 4) 价格口径：档案与 llms.txt 必须都在讲「每个产品页一个指示性价格区间」
const pricing = (profile.tradeTerms && profile.tradeTerms.pricing) || '';
if (!pricing.includes('indicative unit-price range')) {
  fail('tradeTerms.pricing 必须说明「每个产品页一个指示性价格区间」这一现行口径');
}
if (!llmsHas('indicative unit-price range')) {
  fail('llms.txt 未写明「每个产品页一个指示性价格区间」这一现行口径');
}

// 5) 每个型号的规格必须与产品页一致
const products = profile.products || [];
for (const p of products) {
  const specs = pd[p.slug] && pd[p.slug].specs;
  if (!specs) {
    fail('型号「' + p.slug + '」在 messages/en.json 的 productDetail 里不存在');
    continue;
  }
  if (p.energy !== specs.energy.value) fail(p.slug + ' 的能量「' + p.energy + '」≠ 产品页「' + specs.energy.value + '」');
  if (p.flashes !== specs.lamp.value) fail(p.slug + ' 的闪数「' + p.flashes + '」≠ 产品页「' + specs.lamp.value + '」');
  if (p.window !== specs.window.value) fail(p.slug + ' 的窗口「' + p.window + '」≠ 产品页「' + specs.window.value + '」');
  if (p.wavelength !== specs.wavelength.value) fail(p.slug + ' 的波长「' + p.wavelength + '」≠ 产品页「' + specs.wavelength.value + '」');
}
// 覆盖度：产品页里带能量规格的型号都要出现在档案里
for (const slug of Object.keys(pd)) {
  const entry = pd[slug];
  if (!entry || !entry.specs || !entry.specs.energy) continue;
  if (!products.some((p) => p.slug === slug)) {
    fail('产品页型号「' + slug + '」未出现在 supplier.json 的 products 里');
  }
}

// 6) 主体标识符必须与 llms.txt 和 JSON-LD 一致
const ids = (profile.entity && profile.entity.identifiers) || {};
for (const key of Object.keys(ids)) {
  const value = ids[key];
  if (!llms.includes(value)) fail('标识符 ' + key + '（' + value + '）未出现在 llms.txt');
  if (!seo.includes(value)) fail('标识符 ' + key + '（' + value + '）未出现在 SeoHead.astro 的 JSON-LD');
}
if (profile.entity && profile.entity.legalName && !seo.includes(profile.entity.legalName)) {
  fail('JSON-LD 里没有主体名：' + profile.entity.legalName);
}
if (profile.entity && profile.entity.legalNameZh && !llms.includes(profile.entity.legalNameZh)) {
  fail('llms.txt 里没有中文主体名：' + profile.entity.legalNameZh);
}

// 7) 510(k) 编号属于产品 clearance，写在 compliance.fda.number；它必须在 llms.txt 里可查
if (profile.compliance && profile.compliance.fda && profile.compliance.fda.number) {
  if (!llms.includes(profile.compliance.fda.number)) {
    fail('510(k) 编号「' + profile.compliance.fda.number + '」未出现在 llms.txt');
  }
}

// 8) 第三方目录档案：链接必须同时出现在 llms.txt 与 JSON-LD 的 sameAs
for (const d of profile.directoryProfiles || []) {
  if (!llms.includes(d.url)) fail('目录档案 ' + d.name + '（' + d.url + '）未出现在 llms.txt');
  if (!seo.includes(d.url)) fail('目录档案 ' + d.name + '（' + d.url + '）未出现在 JSON-LD 的 sameAs');
}

// 8) 付款方式必须逐项写进 llms.txt（大小写不敏感：正文写 "bank transfer"，语言包写 "Bank Transfer"）
for (const m of methods) {
  if (!llmsHas(m)) fail('付款方式「' + m + '」未出现在 llms.txt');
}

if (problems.length) {
  console.error('[supplier-json] ✗ ' + problems.length + ' 处与站点口径不一致：');
  for (const p of problems) console.error('   ' + p);
  console.error('[supplier-json] 以产品页（messages/en.json）为准修正 supplier.json 或站点文案后重新构建。');
  process.exit(1);
}
console.log(
  '[supplier-json] ✓ ' + products.length + ' 个型号规格、订单阶梯、付款方式、保修条款、价格口径与主体标识符均与站点一致',
);
