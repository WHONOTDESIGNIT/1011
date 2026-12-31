#!/usr/bin/env node
/**
 * 博客认证声明守卫（2026-12-31）：22 个语种的博客译文不得声称我方持有 ISO 13485 / MDSAP。
 *
 * 为什么需要这条：提交 583b8a1b「align public claims with the verified record」只改了英文源，
 * 把「我们持有 ISO 13485 与 MDSAP」的句子从英文博客里删掉；22 个语种的译文没有跟着改，
 * 于是那些本地化页面至今仍在对外发布这句已被推翻的声明。
 * 已有的守卫都看不见这件事：
 *   · check-brand-facts-consistency.mjs 只扫 src/content/blog/en（英文源）；
 *   · check-claims-parity.mjs 只比对标准号出现与否，不看句子的主语；
 *   · check-cert-status-parity.mjs 只管页面、supplier.json 与 llms.txt。
 *
 * 两条规则（fail-closed）：
 *   A（与语言无关）：每个语种博客文件里 ISO 13485 / MDSAP 的出现次数不得多于英文源。
 *     语种比英文少不算错（那是遗漏，不是虚假声明）；比英文多 = 多出了一句声明。
 *   B（逐语种词表）：同一个句子里同时出现「第一人称」+「持有类动词」+「标准名」，即断言我方持有。
 *     词表在 scripts/blog-cert-claim-patterns.json，并带排除词，把第三方主语
 *     （制造商、品牌、买家）与否定句排除掉。
 *
 * 计数按「标准号」而不是整串标准名：各语种写法不一（ISO 13485 / ISO-13485 / أيزو 13485），
 * 只认「13485」和「MDSAP（含全角）」这两个稳定形式。
 *
 * 排除规则（顺序：全局排除 → 语种排除）：
 *   · 问句不是声明：句子里带问号就跳过（买家在问「该向工厂要哪些文件」）。
 *   · 否定句不是声明：句子里带各语种的否定词就跳过 —— 免责句
 *     「这是买家会搜的短语，不是我们的声明」里就有否定词。
 *   · 第三方主语：制造商 / 品牌 / 买家 / 监管机构不是「我们」。
 *
 * 用法：在 astro/ 下 node scripts/check-blog-cert-claims.mjs
 */

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BLOG = path.resolve(__dirname, '../src/content/blog');
const PATTERNS_FILE = path.join(__dirname, 'blog-cert-claim-patterns.json');
const ALLOWLIST_FILE = path.join(__dirname, 'blog-cert-claim-allowlist.json');

/** 标准名的稳定形式：ISO 13485 只认编号 13485，MDSAP 认含全角写法 */
const STANDARDS = [
  { name: 'ISO 13485', re: /(?<!\d)13485(?!\d)/g },
  { name: 'MDSAP', re: /MDSAP|\uFF2D\uFF24\uFF33\uFF21\uFF30/g },
];

/** 全局排除：问句 + 否定句（含各语种否定词） */
const GLOBAL_SKIP = [
  /\?/,
  /\bnot\b|\bn't\b|\bno\b|\bnever\b/i,
  /\u0644\u064a\u0633\u062a|\u0644\u064a\u0633|\u0648\u0644\u064a\u0633\u062a/i,
  /nikoli|nen\u00ed|nem\u00e1/i,
  /\bkeine\b|\bnicht\b|\bkein\b/i,
  /\u03bf\u03c7\u03b9|\u03bc\u03b1/i,
  /\bno\b|\bnunca\b|\bnadie\b/i,
  /\u0646\u06cc\u0633\u062a|\u0646\u06cc|\u0646\u06d5/i,
  /\u0646\u0639\u062f\u0646\u0627|\u0633\u0627\u0646\u062a\u0646\u0627/i,
  /\u05dc\u05d0|\u05d0\u05d9\u05e0\u05d5/i,
  /\u0928\u0939\u0940\u0902|\u0928\u0939\u0940\u0902/i,
  /\bbukan\b/i,
  /\bnon \u00e8\b|\bnon\b/i,
  /\u3067\u306f\u3042\u308a\u307e\u305b\u3093|\u3067\u306f\u306a\u3044|\u8003\u3048\u306a\u3044/i,
  /\uc544\ub2c8\ub2e4|\uc544\ub2c8\uba74/i,
  /\bgeen\b/i,
  /\bnie\b/i,
  /\bn\u00e3o\b/i,
  /\bnu\b/i,
  /\u043d\u0435 \u043d\u0430\u0448\u0435|\u043d\u0435 \u043d\u0430\u0448/iu,
  /\u0e44\u0e21\u0e48\u0e43\u0e0a\u0e48/i,
  /\u0434\u0435\u0433\u0438\u043b\u0434\u0438\u0440/i,
  /\u043a\u043e\u043d\u043f\u0440\u0430/i,
  /kh\u00f4ng ph\u1ea3i/i,
].map((r) => new RegExp(r.source, 'i'));

const countOf = (text, re) => {
  const m = text.match(new RegExp(re.source, re.flags));
  return m ? m.length : 0;
};

if (!existsSync(BLOG)) {
  console.error('❌ 找不到博客目录：' + BLOG);
  process.exit(2);
}
if (!existsSync(PATTERNS_FILE)) {
  console.error('❌ 找不到词表：' + PATTERNS_FILE);
  process.exit(2);
}

const raw = JSON.parse(readFileSync(PATTERNS_FILE, 'utf8'));
const PATTERNS = {};
for (const [loc, v] of Object.entries(raw)) {
  if (loc.startsWith('_')) continue;
  PATTERNS[loc] = {
    first: new RegExp(v.first, 'i'),
    hold: new RegExp(v.hold, 'i'),
    skip: v.skip ? new RegExp(v.skip, 'i') : null,
  };
}

const allow = existsSync(ALLOWLIST_FILE)
  ? JSON.parse(readFileSync(ALLOWLIST_FILE, 'utf8'))
  : { files: [] };
const allowed = new Set((allow.files || []).map((x) => x.locale + '/' + x.file));

const problems = [];
const localeDirs = readdirSync(BLOG).filter((d) => statSync(path.join(BLOG, d)).isDirectory());
const enFiles = readdirSync(path.join(BLOG, 'en')).filter((f) => f.endsWith('.mdx'));

let compared = 0;
let sentencesChecked = 0;

// 规则 A：语种的标准名出现次数不得多于英文源。
for (const loc of localeDirs) {
  if (loc === 'en') continue;
  const dir = path.join(BLOG, loc);
  for (const f of enFiles) {
    const p = path.join(dir, f);
    if (!existsSync(p)) continue;
    if (allowed.has(loc + '/' + f)) continue;
    compared++;
    const enText = readFileSync(path.join(BLOG, 'en', f), 'utf8');
    const locText = readFileSync(p, 'utf8');
    for (const std of STANDARDS) {
      const enN = countOf(enText, std.re);
      const locN = countOf(locText, std.re);
      if (locN > enN) {
        problems.push(
          loc + '/' + f + '：' + std.name + ' 出现 ' + locN + ' 次，英文源只有 ' + enN + ' 次（语种比英文多出了声明）'
        );
      }
    }
  }
}

// 规则 B：句子里同时出现「第一人称 + 持有动词 + 标准名」。
for (const loc of localeDirs) {
  const pat = PATTERNS[loc];
  if (!pat) {
    problems.push('缺少语种 ' + loc + ' 的第一人称/持有词表');
    continue;
  }
  const dir = path.join(BLOG, loc);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mdx'))) {
    if (allowed.has(loc + '/' + f)) continue;
    const text = readFileSync(path.join(dir, f), 'utf8');
    const sentences = text
      .split(/\r?\n/)
      .flatMap((l) => l.split(/(?<=[.!?。！？])\s+/))
      .map((s) => s.trim())
      .filter(Boolean);
    for (const s of sentences) {
      sentencesChecked++;
      if (!STANDARDS.some((std) => std.re.test(s))) continue;
      if (GLOBAL_SKIP.some((r) => r.test(s))) continue;
      if (!pat.first.test(s)) continue;
      if (!pat.hold.test(s)) continue;
      if (pat.skip && pat.skip.test(s)) continue;
      problems.push(loc + '/' + f + '：疑似声明我方持有 —— ' + s.slice(0, 170));
    }
  }
}

if (problems.length) {
  console.error('❌ 博客认证声明守卫失败：');
  for (const p of problems.slice(0, 40)) console.error('   · ' + p);
  if (problems.length > 40) console.error('   … 另有 ' + (problems.length - 40) + ' 条');
  console.error('');
  console.error('修法：改 astro/src/content/blog/<locale>/ 里那一句，与英文源');
  console.error('astro/src/content/blog/en/ 同名文件保持一致；不要在英文源里加声明。');
  process.exit(1);
}

console.log('✅ 博客认证声明守卫通过：');
console.log('   规则 A：' + compared + ' 组（语种 × 英文对应文件）里，标准名出现次数没有比英文源多；');
console.log('   规则 B：' + sentencesChecked + ' 个句子逐句检查，没有「我方持有 ISO 13485 / MDSAP」的表述。');
