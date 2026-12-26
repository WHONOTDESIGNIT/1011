/**
 * 认证声明识别规则（供各守卫共用）。
 *
 * 这里只回答一个问题：**一段文字里有没有标准号 / 认证体系名**。
 * 它不判断任何一项认证的现状，不预设任何一句话该怎么写，也不写死任何一项认证。
 *
 *   STD_FAMILIES：必须带编号的标准族（ISO 13485、IEC 62471、EN 60335-1、GB 4706.1-2005…）。
 *   CERT_SYSTEMS：可以独立出现的认证体系名（CE、MDR、MDSAP、MDL、MDEL）。
 *
 * 大小写敏感：标准号一律大写书写；西语的 "en 2026"、荷兰语的 "en 20" 不是标准号。
 */

export const STD_FAMILIES = [
  'ISO', 'IEC', 'EN', 'GB', 'UL', 'ANSI', 'JIS', 'KS', 'CISPR', 'ASTM', 'ISTA',
];
export const CERT_SYSTEMS = ['MDSAP', 'MDL', 'MDEL', 'MDR', 'CE'];

// 前界用 ASCII 判定：阿拉伯语等语言里连接词常与后面的词直接相连（如 وGB、وMDR），
// 若按 Unicode 字母判定会把真实的标准号一并漏掉。
// 后界只挡拉丁字母与数字：中日韩、阿拉伯、希伯来等语言把标准号与文字直接相连
// （CEマーク、وMDR），这些是要认出来的，不能挡。
const STD_RE = new RegExp(
  String.raw`(?<![A-Za-z0-9])(?:${STD_FAMILIES.join('|')})[ \t]*([0-9]+(?:[.\-/][0-9]+)*)`,
  'gu'
);
const CERT_RE = new RegExp(
  String.raw`(?<![A-Za-z0-9])(?:${CERT_SYSTEMS.join('|')})(?![\p{Script=Latin}\p{N}])`,
  'gu'
);
const K_RE = /(?<![A-Za-z0-9])K[0-9]{6}(?![A-Za-z0-9])/g;
const LOOSE_NUM_RE = /^[0-9]+(?:[.\-/][0-9]+)*$/;

// 各书写系统的数字位 → ASCII。Number('۲') 是 NaN，所以要自己映射。
const DIGIT_BASE = [
  [0x0660, 0x0669], // 阿拉伯-印度数字 ٠-٩
  [0x06f0, 0x06f9], // 扩展阿拉伯-印度数字 ۰-۹（波斯语用这一套）
  [0x0966, 0x096f], // 天城文数字
  [0xff10, 0xff19], // 全角数字
];
function digitValue(codePoint) {
  if (codePoint >= 0x30 && codePoint <= 0x39) return codePoint - 0x30;
  for (const [lo, hi] of DIGIT_BASE) {
    if (codePoint >= lo && codePoint <= hi) return codePoint - lo;
  }
  return null;
}

/** 标准号集合：族 + 完整编号（例如 "ISO 13485"、"GB 4706.1-2005"、"K222537"） */
export function designationSet(value) {
  const out = new Set();
  const text = String(value);
  for (const m of text.matchAll(STD_RE)) {
    const fam = m[0].slice(0, m[0].length - m[1].length).trim().toUpperCase();
    out.add(fam + ' ' + m[1]);
  }
  for (const m of text.matchAll(CERT_RE)) out.add(m[0].toUpperCase());
  for (const m of text.matchAll(K_RE)) out.add(m[0]);
  return [...out].sort();
}

/** 去掉全部标准标识后，剩下的自然语言词 */
export function contentWords(value) {
  let rest = String(value);
  rest = rest.replace(K_RE, ' ');
  rest = rest.replace(STD_RE, ' ');
  rest = rest.replace(CERT_RE, ' ');
  const words = [];
  for (const token of rest.split(/[\s,;:/()[\]{}'"«»„”‘’—–-]+/)) {
    if (!token) continue;
    if (LOOSE_NUM_RE.test(token)) continue;
    const letters = token.match(/\p{L}/gu) || [];
    if (letters.length >= 4) words.push(token);
  }
  return words;
}

/** 整值是不是一个标准名 / 型号（不含任何说明文字） */
export function isPureStandardName(value) {
  return designationSet(value).length > 0 && contentWords(value).length === 0;
}

/**
 * 数字归一：各书写系统统一成 ASCII，去掉千位分隔符，再取 >=4 位的词
 * （年份、编号、数量）。所以 "1,500" 与波斯语的 "۱۵۰۰" 归一后是同一个数。
 */
export function numericTokens(value) {
  const out = new Set();
  let normalised = String(value).replace(/\p{Nd}/gu, (c) => {
    const v = digitValue(c.codePointAt(0));
    return v === null ? c : String(v);
  });
  normalised = normalised.replace(/(?<=\d)[,\s\u00a0\u066c](?=\d)/g, '');
  for (const m of normalised.matchAll(/\d+/g)) {
    if (m[0].length >= 4) out.add(m[0]);
  }
  return out;
}

/** 原文片段比对用的归一：只留字母数字 */
export function flat(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
}
