#!/usr/bin/env node
/**
 * 价格区间守卫（2026-12-25 业主裁定 P9）。
 *
 * 背景：P2（2026-12-12）把全部公开单价撤下，改成「询盘商议」。P9（2026-12-25）把口径
 * 改成「每个产品对外一个模糊区间」。区间一旦上线，以下四件事必须同时成立，否则构建失败：
 *
 *   1. 产品集合与区间集合互补：每个产品要么有区间，要么在豁免名单里（hebe / wooden
 *      没有 BOM 阶梯，业主裁定不公开）。漏一个 → 某个产品页悄悄没有价格。
 *   2. 区间上下限合法：正数、min < max。
 *   3. 21 个语种都有 priceRangeLabel / priceRangeNote，且已翻译（不得与英文逐字相同）。
 *      缺键 = 本地化页面静默回退到英文（2026-12-25 同一轮修过的那类缺陷）。
 *   4. 代码里的区间集合与 docs/pricing-published-ranges.md 表格里的完全一致 —— 文档是
 *      仓库内唯一的公开价格数据，两者不能各改各的。
 *
 * 用法：node scripts/check-product-pricing.mjs（只读源文件，秒级）
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const REPO = path.resolve(ROOT, '..');
const MESSAGES = process.env.LOCALE_MESSAGES_DIR || path.join(ROOT, 'messages');
const DATA_FILE = path.join(ROOT, 'src', 'data', 'product-pricing.json');
const DOC_FILE = path.join(REPO, 'docs', 'pricing-published-ranges.md');
const PAGE_FILE = path.join(ROOT, 'src', 'pages', 'products', '[slug].astro');

const problems = [];

if (!existsSync(DATA_FILE)) {
  console.error('❌ 缺少 ' + DATA_FILE);
  process.exit(2);
}
if (!existsSync(DOC_FILE)) {
  console.error('❌ 缺少 ' + DOC_FILE);
  process.exit(2);
}

const data = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
const ranges = data.ranges || {};
const exempt = new Set(data.exempt || []);
const en = JSON.parse(readFileSync(path.join(MESSAGES, 'en.json'), 'utf8'));

const get = (obj, dotted) => dotted.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), obj);
const format = (r) => '$' + r.min.toFixed(2) + ' ~ $' + r.max.toFixed(2);

// ── 1. 产品集合与区间集合必须互补 ──────────────────────────────────
const products = Object.entries(en.productDetail || {})
  .filter(([, v]) => v && typeof v === 'object' && v.specs)
  .map(([k]) => k)
  .sort();

for (const slug of products) {
  const hasRange = Object.prototype.hasOwnProperty.call(ranges, slug);
  const isExempt = exempt.has(slug);
  if (hasRange && isExempt) problems.push(slug + ': 同时出现在区间表与豁免名单里');
  if (!hasRange && !isExempt) problems.push(slug + ': 没有公开区间，也不在豁免名单里（产品页会没有价格）');
}
for (const slug of Object.keys(ranges)) {
  if (!products.includes(slug)) problems.push(slug + ': 区间表里有这个机型，但产品页没有它');
}
for (const slug of exempt) {
  if (!products.includes(slug)) problems.push(slug + ': 豁免名单里的机型不存在');
}

// ── 2. 区间上下限合法 ───────────────────────────────────────────────
for (const [slug, r] of Object.entries(ranges)) {
  if (!r || typeof r.min !== 'number' || typeof r.max !== 'number') {
    problems.push(slug + ': 区间不是数字');
    continue;
  }
  if (!(r.min > 0) || !(r.max > 0)) problems.push(slug + ': 区间必须为正数');
  if (!(r.min < r.max)) problems.push(slug + ': 下限必须小于上限（' + r.min + ' vs ' + r.max + '）');
}

// ── 3. 21 个语种的两个新键必须存在且已翻译 ─────────────────────────
const REQUIRED = ['productDetail.priceRangeLabel', 'productDetail.priceRangeNote'];
const locales = readdirSync(MESSAGES)
  .filter((f) => f.endsWith('.json') && f !== 'en.json')
  .map((f) => f.replace(/\.json$/, ''))
  .sort();

for (const locale of locales) {
  const msg = JSON.parse(readFileSync(path.join(MESSAGES, locale + '.json'), 'utf8'));
  for (const key of REQUIRED) {
    const value = get(msg, key);
    if (typeof value !== 'string' || !value.trim()) {
      problems.push(locale + ': ' + key + ' 缺失（本地化产品页会回退成英文）');
      continue;
    }
    if (value === get(en, key)) problems.push(locale + ': ' + key + ' 与英文完全相同（未翻译）');
  }
}

// ── 4. 代码里的区间必须与公开文档表格一致 ───────────────────────────
const doc = readFileSync(DOC_FILE, 'utf8');
const docRanges = new Set([...doc.matchAll(/\$[\d.]+\s*~\s*\$[\d.]+/g)].map((m) => m[0].replace(/\s+/g, ' ')));
const codeRanges = new Set(Object.values(ranges).map((r) => format(r)));
for (const r of codeRanges) {
  if (!docRanges.has(r)) problems.push('docs/pricing-published-ranges.md 里没有 ' + r + '（代码与文档不一致）');
}
for (const r of docRanges) {
  if (!codeRanges.has(r)) problems.push('docs/pricing-published-ranges.md 里的 ' + r + ' 在代码里不存在');
}

// ── 6. 语种里不得出现英文没有的金额或旧量价档位 ─────────────────────
// 2026-12-12 撤价（P2）漏掉了 productDetail.themis.priceNote：21 个语种里 20 个还在写
// 「100–999 与 1,000–4,999 台的价格与源目录一致」，而英文早已改成「询盘商议」。
// 口径：语种值里出现金额或旧档位，而英文同一键没有 → 残留。
const AMOUNT = /(\$\s?\d[\d.,]*)|(\bUSD\s?\d)|(\bEUR\s?\d)|(\bCNY\s?\d)|(\bRMB\s?\d)/i;
// 旧量价档位：允许 1.000 / 1,000 / 1 000 三种千分位写法，分隔符含 - – — ~ 〜
const OLD_TIER = /\b(100|500|1[., ]?000|3[., ]?000|5[., ]?000)\s*[-–—~〜]\s*(499|999|2[., ]?999|4[., ]?999)\b/;
const flatAll = (o, prefix = '', out = []) => {
  for (const [k, v] of Object.entries(o)) {
    const kk = prefix ? prefix + '.' + k : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatAll(v, kk, out);
    else out.push([kk, v]);
  }
  return out;
};
const enFlat = new Map(flatAll(en));
for (const locale of locales) {
  const msg = JSON.parse(readFileSync(path.join(MESSAGES, locale + '.json'), 'utf8'));
  for (const [key, value] of flatAll(msg)) {
    if (typeof value !== 'string' || !value.trim()) continue;
    if (!AMOUNT.test(value) && !OLD_TIER.test(value)) continue;
    const enValue = enFlat.get(key);
    if (typeof enValue === 'string' && (AMOUNT.test(enValue) || OLD_TIER.test(enValue))) continue;
    problems.push(locale + ': ' + key + ' 出现了英文侧没有的金额或旧量价档位（撤价残留）');
  }
}
// ── 5. 产品页必须真的渲染这个区间 ───────────────────────────────────
if (!existsSync(PAGE_FILE)) {
  problems.push('产品页源文件不存在: ' + PAGE_FILE);
} else {
  const page = readFileSync(PAGE_FILE, 'utf8');
  for (const key of REQUIRED.map((k) => k.replace('productDetail.', 'productDetail.'))) {
    if (!page.includes(key)) problems.push('产品页没有引用 ' + key);
  }
  if (!page.includes('getPublishedPriceRangeText')) problems.push('产品页没有引用价格区间数据');
}

if (problems.length) {
  console.error('❌ 价格区间守卫未通过（' + problems.length + ' 项）');
  for (const p of problems.slice(0, 40)) console.error('   · ' + p);
  if (problems.length > 40) console.error('   … 其余 ' + (problems.length - 40) + ' 项');
  process.exit(1);
}

console.log('✅ 价格区间守卫通过：' + products.length + ' 个产品（' + Object.keys(ranges).length + ' 个有区间、' + exempt.size + ' 个豁免），' + locales.length + ' 个语种的新键已翻译，代码与公开文档一致');
