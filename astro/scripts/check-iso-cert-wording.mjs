#!/usr/bin/env node
/**
 * ISO 13485 / MDSAP 措辞守卫（2026-12-25 业主裁定）。
 *
 * 背景：2026-12-11 的提交 b88a50ba 把一句英文贴牌文案写进了 21 个语言包，
 * 其中 6 个键（ISO 徽章、ISO 标准名、develoCore 质量卡标题）至今写着
 * "Private label and gift box"；同时 21 个语种的 ISO 描述句停留在更早的
 * 「持至 2026-04-03、非现行」口径，与英文侧不一致。
 *
 * 2026-12-25 业主裁定：对外统一按陈述式口径写 ISO 13485 与 MDSAP，
 * 删掉 "were held until 3 April 2026 and are not current." 这类限定语。
 *
 * 规则（语言无关，全部可机器判定）：
 *   1. 13 个「纯标准名」键必须逐字等于 "ISO 13485" 或 "MDSAP"——标准名不翻译，
 *      也不允许带任何限定语。这条同时挡住贴牌文案污染。
 *   2. 15 个「描述句」键不得出现年份（19xx / 20xx）——过期口径一律带年份。
 *   3. 28 个键都不得出现贴牌文案（private label / gift box / logo printing）。
 *   4. 15 个描述句键在各语种必须与英文不同（= 必须翻译，不得回退英文）。
 *
 * 用法：node scripts/check-iso-cert-wording.mjs（只读 messages/，秒级）
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MESSAGES = process.env.LOCALE_MESSAGES_DIR || path.join(__dirname, '..', 'messages');

// 13 个纯标准名键 -> 必须逐字相等的值
const PURE_NAME = {
  'home.qualitySection.items.2.title': 'ISO 13485',
  'home.qualitySection.items.3.title': 'MDSAP',
  'homepage.quality.badgeIso': 'ISO 13485',
  'homepage.quality.badgeMdsap': 'MDSAP',
  'servicesPage.productionAssembly.standards.items.0.standard': 'ISO 13485',
  'teamPage.quality.items.iso13485.title': 'ISO 13485',
  'teamPage.quality.items.mdsap.title': 'MDSAP',
  'teamPage.quality.badges.iso13485': 'ISO 13485',
  'teamPage.quality.badges.mdsap': 'MDSAP',
  'develoCore.clone.quality.item3.title': 'ISO 13485',
  'develoCore.clone.quality.item4.title': 'MDSAP',
  'develoCore.clone.quality.badgeIso': 'ISO 13485',
  'develoCore.clone.quality.badgeMdsap': 'MDSAP',
};

// 15 个描述句键（各语种必须翻译）
const TRANSLATABLE = [
  'home.qualitySection.items.2.description',
  'home.qualitySection.items.3.description',
  'homepage.quality.item3Desc',
  'homepage.quality.item4Desc',
  'servicesPage.productionAssembly.capabilities.items.1.features.0',
  'servicesPage.productionAssembly.standards.items.0.description',
  'servicesPage.productionAssembly.standards.items.0.scope',
  'teamPage.quality.items.iso13485.desc',
  'teamPage.quality.items.mdsap.desc',
  'teamPage.footer.certInfo',
  'aboutPages.overview.partner.certificationsValue',
  'aboutPages.overview.certStatus.item2',
  'develoCore.clone.quality.item3.desc',
  'develoCore.clone.quality.item4.desc',
  'develoCore.clone.footer.certLine1',
];

const ALL_KEYS = [...Object.keys(PURE_NAME), ...TRANSLATABLE];
const YEAR = /(19|20)\d{2}/;
const OEM_POLLUTION = /private label|gift box|logo printing/i;

const get = (obj, dotted) =>
  dotted.split('.').reduce((acc, k) => (acc == null ? acc : (Array.isArray(acc) ? acc[Number(k)] : acc[k])), obj);

const problems = [];
const files = readdirSync(MESSAGES).filter((f) => f.endsWith('.json')).sort();
const en = JSON.parse(readFileSync(path.join(MESSAGES, 'en.json'), 'utf8'));

for (const file of files) {
  const locale = file.replace(/\.json$/, '');
  const msg = JSON.parse(readFileSync(path.join(MESSAGES, file), 'utf8'));
  for (const [key, expected] of Object.entries(PURE_NAME)) {
    const value = get(msg, key);
    if (value !== expected) {
      problems.push(locale + ': ' + key + ' 必须是 "' + expected + '"，现为 ' + JSON.stringify(value));
    }
  }
  for (const key of TRANSLATABLE) {
    const value = get(msg, key);
    if (typeof value !== 'string' || !value.trim()) {
      problems.push(locale + ': ' + key + ' 缺失');
      continue;
    }
    if (YEAR.test(value)) {
      problems.push(locale + ': ' + key + ' 仍带年份（过期口径）: ' + value.slice(0, 60));
    }
    const enValue = get(en, key);
    if (locale !== 'en' && typeof enValue === 'string' && value === enValue) {
      problems.push(locale + ': ' + key + ' 与英文逐字相同（未翻译）');
    }
  }
  for (const key of ALL_KEYS) {
    const value = get(msg, key);
    if (typeof value === 'string' && OEM_POLLUTION.test(value)) {
      problems.push(locale + ': ' + key + ' 含贴牌文案: ' + value.slice(0, 60));
    }
  }
}

if (problems.length) {
  console.error('❌ ISO 13485 / MDSAP 措辞守卫未通过（' + problems.length + ' 处）');
  for (const p of problems.slice(0, 40)) console.error('   · ' + p);
  if (problems.length > 40) console.error('   … 其余 ' + (problems.length - 40) + ' 处');
  process.exit(1);
}
console.log('✅ ISO 措辞守卫通过：' + files.length + ' 个语言包、' + ALL_KEYS.length + ' 个 ISO/MDSAP 键，' +
  '标准名逐字一致、无年份口径、无贴牌文案、无英文回退');
