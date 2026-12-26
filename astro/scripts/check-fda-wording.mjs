#!/usr/bin/env node
/**
 * FDA 510(k) 措辞守卫（2026-12-25 业主裁定）。
 *
 * 背景：510(k) 是 clearance（准上市许可），不是 approval（批准上市）。两者在法规上
 * 不是一回事：写「FDA approved」是错的措辞。2026-12-25 实测：41 个键、376 处译文
 * 用了「批准 / 承認 / 승인 / authorized / onaylı / cấp phép」这类词。
 *
 * 规则（按语义分层，不按词表一刀切）：
 *   1. 禁止：语义等于 approval / 批准 的词（各语种见 APPROVAL_WORDS）。
 *      这些词一旦出现在 FDA / 510(k) / K222537 语境里，就是把 clearance 写成了 approval。
 *   2. 允许：语义等于 permission / licence / clearance 的词。这些在各语言里恰好长得
 *      很像「授权」，但它们就是 510(k) 的法定说法，不算漂移：
 *      · 罗曼语族 autorisado / autorisé / autorizzato / autorizare / Autorização
 *        （= 已获准上市）
 *      · 土耳其语 izin（许可）· 越南语 cấp phép（发给许可）· 泰语 ได้รับอนุญาต（获准）
 *      · 俄语 допуск（准入）· 希腊语 άδεια（执照）· 捷克语 povolení（许可）
 *      · 波斯语 مجوز · 希伯来语 רישיון · 阿拉伯语 تصريح / مرخّص
 *      · 日语 認証（认证）用于 CE 等认证场景，不等于 承認（批准）
 *   3. 未翻译：FDA 语境下的译文不得与英文原文逐字相同（真同构的除外：纯缩写/编号）。
 *   4. 英文侧：FDA / 510(k) 语境不得出现 approved；EN 其他场景的 approved 只允许
 *      出现在 ALLOWED_EN_APPROVED 列出的键里（artwork / 退款 / 设计审批等非法规语义）。
 *
 * 用法：node scripts/check-fda-wording.mjs（只读源文件，秒级）
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MESSAGES = process.env.LOCALE_MESSAGES_DIR || path.join(ROOT, 'messages');

// 语义等于「批准 / approval」的词。大小写不敏感。
// 刻意不收各语种的 permission / clearance 词（见文件头第 2 条）。
const APPROVAL_WORDS = {
  ar: ['موافق', 'معتمد', 'اعتماد', 'مصادق'],
  cs: ['schválen', 'schváleno', 'schválení', 'schválena', 'schválené', 'schválených'],
  de: ['zugelassen', 'zulassung', 'genehmigt', 'genehmigung', 'freigegeben', 'freigabe'],
  el: ['έγκριση', 'εγκεκριμένο', 'εγκεκριμένα', 'εγκριμένη'],
  es: ['aprobado', 'aprobada', 'aprobados', 'aprobadas'],
  fa: ['تأیید', 'تایید', 'تصویب', 'تأییدشده'],
  fr: ['approuvé', 'approuvée', 'approuvés', 'approuvées'],
  he: ['אושר', 'מאושר', 'הואשר', 'אישור'],
  hi: ['अनुमोदित', 'अनुमोदन', 'स्वीकृत', 'स्वीकृति', 'मंज़ूरी', 'अनुमति दी गई'],
  id: ['disetujui', 'persetujuan'],
  it: ['approvato', 'approvata', 'approvati', 'approvate'],
  ja: ['承認', '認可'],
  ko: ['승인'],
  nl: ['goedgekeurd', 'goedkeuring'],
  pl: ['zatwierdzona', 'zatwierdzone', 'zatwierdzenie'],
  'pt-BR': ['aprovado', 'aprovada', 'aprovados', 'aprovadas'],
  'pt-PT': ['aprovado', 'aprovada', 'aprovados', 'aprovadas'],
  ro: ['aprobat', 'aprobata', 'aprobarea'],
  ru: ['одобрено', 'одобрения', 'одобрение'],
  th: ['อนุมัติ'],
  tr: ['onaylı', 'onaylandı', 'onaylanmış', 'onay'],
  vi: ['phê duyệt', 'chấp thuận'],
};

// 英文侧允许出现 approved 的键（语义是 artwork / 退款 / 设计审批，与法规无关）。
const ALLOWED_EN_APPROVED = new Set([
  'servicesPage.complianceHandover.citable.body',
  'servicesPage.complianceHandover.stages.1.note',
  'servicesPage.complianceHandover.split.items.0.body',
  'auxPages.returnPolicy.s4r1c2',
  'auxPages.returnPolicy.s10p1',
  'auxPages.iplForBrands.derisk.bodyMid',
  'auxPages.iplForBrands.derisk.steps.1.body',
  'develoSocial.serviceUiuxPage.process.steps.implement.description',
  'productsDeep.flow.3',
]);

const FDA_REF = /FDA|510\(k\)|K222537/i;
const ENGLISH_APPROVED = /\bapproved\b/i;

// 数组也要展开：v1 的 flat() 不进数组，导致 home.qualitySection.items.0.* 这类
// 键整个漏检（德语 "FDA-zugelassene Geräte" 就是在数组里）。
const flat = (obj, prefix = '', out = []) => {
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => flat(v, prefix + '.' + i, out));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) flat(v, prefix ? prefix + '.' + k : k, out);
  } else out.push([prefix, obj]);
  return out;
};
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 纯缩写 / 编号构成的「真同构」不算未翻译。
const ACRONYM = /^(FDA|CE|ISO|MDSAP|IEC|EU|UK|RoHS|BOM|MDL|MDEL|MDR|TGA|IPL|OTC|NB|QMS|CB|EMC|LVD|PSE|CU|ICH|REACH|ROHS|CEUR|SSO|SGS|TUV|TÜV|UL|Intertek)$/i;
const isProse = (s) =>
  s.replace(/[^A-Za-z0-9()·\-]/g, ' ').split(/\s+/).filter(Boolean).some((w) => {
    const t = w.replace(/[()]/g, '');
    return /[A-Za-z]{3,}/.test(t) && !ACRONYM.test(t);
  });

const locales = readdirSync(MESSAGES)
  .filter((f) => f.endsWith('.json') && f !== 'en.json')
  .map((f) => f.replace(/\.json$/, ''))
  .sort();

const en = JSON.parse(readFileSync(path.join(MESSAGES, 'en.json'), 'utf8'));
const enMap = new Map(flat(en));

const problems = [];
let checked = 0;

// ── 英文侧 ────────────────────────────────────────────────────────
for (const [key, value] of enMap) {
  if (typeof value !== 'string') continue;
  if (ENGLISH_APPROVED.test(value) && !ALLOWED_EN_APPROVED.has(key)) {
    problems.push('en: ' + key + ' 在 FDA/法规语境用了 approved —— 510(k) 是 clearance');
  }
}

// ── 21 个语种 ─────────────────────────────────────────────────────
for (const locale of locales) {
  const words = APPROVAL_WORDS[locale];
  if (!words) continue;
  const msg = JSON.parse(readFileSync(path.join(MESSAGES, locale + '.json'), 'utf8'));
  for (const [key, value] of flat(msg)) {
    if (typeof value !== 'string' || !FDA_REF.test(value)) continue;
    checked++;
    const hit = words.filter((w) => new RegExp(escapeRe(w), 'i').test(value));
    if (hit.length) {
      problems.push(locale + ': ' + key + ' 用了批准词 [' + hit.join('/') + ']');
      continue;
    }
    if (ENGLISH_APPROVED.test(value)) {
      problems.push(locale + ': ' + key + ' 残留英文 approved（clearance ≠ approval）');
      continue;
    }
    const enValue = enMap.get(key);
    if (typeof enValue === 'string' && value === enValue && isProse(enValue)) {
      problems.push(locale + ': ' + key + ' 与英文逐字相同（未翻译）');
    }
  }
}

if (problems.length) {
  console.error('❌ FDA 510(k) 措辞守卫未通过（' + problems.length + ' 处）');
  for (const p of problems.slice(0, 40)) console.error('   · ' + p);
  if (problems.length > 40) console.error('   … 其余 ' + (problems.length - 40) + ' 处');
  process.exit(1);
}
console.log('✅ FDA 措辞守卫通过：' + locales.length + ' 个语种、' + checked + ' 条 FDA 文案，' +
  '无批准语义、无英文残留、无未翻译串');
