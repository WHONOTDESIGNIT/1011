#!/usr/bin/env node
// 语言包合规守卫：21 个语种不能把英文合规文案留在认证字段里。
//
// 背景（2026-12-24）：提交 b88a50ba（2026-11-03）把一句英文贴牌文案写进了
// 21 个语言包的 607 个键，其中包含 ISO 13485 / MDSAP 相关的合规字段。同一轮里
// 21 个语种还停留在更早的文案，仍然在宣称持有医疗器械质量管理体系认证。
// 构建全绿、没有任何守卫报警 —— 直到有人把 21 个语言包逐字比对了一遍。
//
// 规则：
//   1. locale-forbidden.json 里登记的「键 -> 曾经的坏值」逐条比对，出现即失败。
//   2. 那句被注入的英文营销文案不得出现在任何语言包的任何值里。
//   3. 被监控的合规键在每个语种都必须有值，且不得与英文完全相同（= 没翻译）。
//
// 用法：node scripts/check-locale-cert-claims.mjs（只读 messages/，秒级）
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MESSAGES = process.env.LOCALE_MESSAGES_DIR || path.resolve(__dirname, '../messages');
const FORBIDDEN = path.join(__dirname, 'locale-forbidden.json');

const INJECTED =
  'Open for beauty brands and personal care brands: private label, logo printing, and gift box customisation.';

if (!existsSync(FORBIDDEN)) {
  console.error('❌ 缺少 ' + FORBIDDEN);
  process.exit(2);
}

const forbidden = JSON.parse(readFileSync(FORBIDDEN, 'utf8'));
const en = JSON.parse(readFileSync(path.join(MESSAGES, 'en.json'), 'utf8'));

function get(obj, dotted) {
  return dotted.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), obj);
}

// 必填键：这些键在每个语种都必须有值，且不得与英文逐字相同（= 没翻译）。
// About 页的 certStatus / supplyChain 两块就属于这类：英文有、21 语种全缺，
// 本地化页面会静默回退到英文（合规声明整块变英文）。
const REQUIRED_LOCALE_KEYS = [
  'aboutPages.overview.certStatus.title',
  'aboutPages.overview.certStatus.item1',
  'aboutPages.overview.certStatus.item2',
  'aboutPages.overview.certStatus.item3',
  'aboutPages.overview.supplyChain.title',
  'aboutPages.overview.supplyChain.body',
];

// 这些键的英文值本身就是标准名（ISO 13485 / MDSAP）。标准名在任何语言里都不翻译，
// 与英文逐字相同是正确状态，不是「没翻译」（2026-12-25 业主裁定后新增）。
const IDENTICAL_BY_DESIGN = new Set([
  'home.qualitySection.items.2.title',
  'home.qualitySection.items.3.title',
  'homepage.quality.badgeIso',
  'homepage.quality.badgeMdsap',
  'servicesPage.productionAssembly.standards.items.0.standard',
  'teamPage.quality.items.iso13485.title',
  'teamPage.quality.items.mdsap.title',
  'teamPage.quality.badges.iso13485',
  'teamPage.quality.badges.mdsap',
  'develoCore.clone.quality.item3.title',
  'develoCore.clone.quality.item4.title',
  'develoCore.clone.quality.badgeIso',
  'develoCore.clone.quality.badgeMdsap',
]);

const problems = [];
let checked = 0;

for (const [locale, keys] of Object.entries(forbidden)) {
  const file = path.join(MESSAGES, locale + '.json');
  if (!existsSync(file)) {
    problems.push(locale + ': 语言包缺失');
    continue;
  }
  const msg = JSON.parse(readFileSync(file, 'utf8'));

  for (const [key, bad] of Object.entries(keys)) {
    checked++;
    const now = get(msg, key);
    if (typeof now !== 'string' || !now.trim()) {
      problems.push(locale + ': ' + key + ' 缺失或不是字符串');
      continue;
    }
    if (now === bad) {
      problems.push(locale + ': ' + key + ' 仍是旧的坏文案（未翻译）');
      continue;
    }
    const enValue = get(en, key);
    if (typeof enValue === 'string' && now === enValue && !IDENTICAL_BY_DESIGN.has(key)) {
      problems.push(locale + ': ' + key + ' 与英文完全相同（未翻译）');
    }
  }

  (function walk(value, keyPath) {
    if (typeof value === 'string') {
      if (value === INJECTED) problems.push(locale + ': ' + keyPath + ' 含被注入的英文营销文案');
    } else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) walk(v, keyPath ? keyPath + '.' + k : k);
    }
  })(msg, '');
}

// ── 必填键检查 ────────────────────────────────────────────────
for (const file of readdirSync(MESSAGES)) {
  if (!file.endsWith('.json')) continue;
  const locale = file.replace(/\.json$/, '');
  if (locale === 'en') continue;
  const msg = JSON.parse(readFileSync(path.join(MESSAGES, file), 'utf8'));
  for (const key of REQUIRED_LOCALE_KEYS) {
    const value = get(msg, key);
    if (typeof value !== 'string' || !value.trim()) {
      problems.push(locale + ': ' + key + ' missing (localized page falls back to English)');
      continue;
    }
    const enValue = get(en, key);
    if (typeof enValue === 'string' && value === enValue) {
      problems.push(locale + ': ' + key + ' identical to English (untranslated)');
    }
  }
}
if (problems.length) {
  console.error('❌ 语言包合规守卫未通过（' + problems.length + ' 项）');
  for (const p of problems.slice(0, 40)) console.error('   · ' + p);
  if (problems.length > 40) console.error('   … 其余 ' + (problems.length - 40) + ' 项');
  process.exit(1);
}

console.log('✅ 语言包合规守卫通过：' + Object.keys(forbidden).length + ' 个语种、' + checked + ' 个认证键 + ' + REQUIRED_LOCALE_KEYS.length + ' 个必填键，无旧文案、无英文回退');
