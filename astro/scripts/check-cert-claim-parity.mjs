#!/usr/bin/env node
/**
 * 认证声明跨语种守卫（通用规则）。
 *
 * 这条守卫不判断任何一项认证的现状，也不写死任何一句文案、任何一个具体标准号、
 * 任何一种语言。它只做一件事：**英文源是唯一基准**。
 *
 *   规则 1（标准号集合一致）
 *     英文源的值如果提到了标准号 / 认证体系，各语种提到的必须是同一批。多一个、
 *     少一个、换一族，都算漂移。
 *
 *   规则 2（标准名不得加注）
 *     英文源的值如果本身就是一个标准名，各语种只能写这个标准名（连接词除外），
 *     不得翻译、不得附加任何说明。
 *
 *   规则 3（不得凭空多出数字）
 *     认证句里的数字（年份、编号、数量）必须在英文源里也出现。译文自行补出的数字
 *     通常是一个被写进常驻文案的具体事实。
 *
 *   规则 4（不得夹带别处的英文原文）
 *     认证槽的译文里不得出现英文源其它位置的原文片段——那是被注入的文案。
 *
 *   规则 5（自然语言必须翻译）
 *     英文源如果是自然语言句子，译文不得与英文源逐字相同（不得回退英文）。
 *
 * 规则不预设任何认证的现状，也不写死某句话该怎么写：英文源改了，所有语种跟着改，
 * 守卫自动跟着走。认证现状由业主裁定与 docs/claims-evidence.md 的证据台账控制。
 *
 * 用法：node scripts/check-cert-claim-parity.mjs [--report=<file.tsv>]
 *      只读 astro/messages/，秒级；LOCALE_MESSAGES_DIR 可覆盖读取目录。
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  designationSet,
  contentWords,
  isPureStandardName,
  numericTokens,
  flat,
} from './cert-claim-rules.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MESSAGES = process.env.LOCALE_MESSAGES_DIR || path.join(__dirname, '..', 'messages');
const reportArg = process.argv.find((a) => a.startsWith('--report='));
const REPORT = reportArg ? reportArg.slice('--report='.length) : null;

// 像路径 / 资源名的值（例如图片）本来就不该翻译
const PATH_LIKE = /(^|\/)[^\s]*\.(png|jpe?g|webp|svg|avif|mp4|webm|pdf)$|\/images\//i;

const get = (obj, segments) =>
  segments.reduce(
    (acc, key) => (acc == null ? acc : Array.isArray(acc) ? acc[Number(key)] : acc[key]),
    obj
  );

const walk = (node, segments, out) => {
  if (typeof node === 'string') {
    out.push({ segments, value: node });
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((item, i) => walk(item, [...segments, i], out));
    return;
  }
  if (node && typeof node === 'object') {
    for (const key of Object.keys(node)) walk(node[key], [...segments, key], out);
  }
};

const files = readdirSync(MESSAGES).filter((f) => f.endsWith('.json')).sort();
const en = JSON.parse(readFileSync(path.join(MESSAGES, 'en.json'), 'utf8'));

const enEntries = [];
walk(en, [], enEntries);

// 守卫范围完全由英文源决定：英文源里没有标准号 / 认证体系的键，不在本守卫范围内。
const scopeKeys = [];
for (const entry of enEntries) {
  if (designationSet(entry.value).length) scopeKeys.push(entry);
}

// 规则 4 的素材：英文源其它位置的原文片段（无数字、足够长、含小写字母的自然语言）
const fragments = [];
for (const entry of enEntries) {
  const norm = flat(entry.value);
  if (norm.length < 18) continue;
  if (/\d/.test(norm)) continue;
  if (!/[a-z]/.test(entry.value)) continue;
  fragments.push({ segments: entry.segments, norm });
}

const problems = [];
const rows = [];
let checked = 0;

const report = (rule, locale, key, enValue, curValue, note) => {
  problems.push(locale + ': ' + key + ' ' + note + ' :: ' + curValue.slice(0, 60));
  rows.push([rule, locale, key, enValue, curValue, note].join('\t'));
};

for (const file of files) {
  const locale = file.replace(/\.json$/, '');
  const msg = JSON.parse(readFileSync(path.join(MESSAGES, file), 'utf8'));

  for (const { segments, value } of scopeKeys) {
    const current = get(msg, segments);
    const key = segments.join('.');
    checked++;
    if (typeof current !== 'string' || !current.trim()) {
      report('missing', locale, key, value, String(current), '缺失或为空');
      continue;
    }
    // 规则 1：标准号集合一致
    const enSet = designationSet(value);
    const nowSet = designationSet(current);
    if (JSON.stringify(enSet) !== JSON.stringify(nowSet)) {
      report('R1', locale, key, value, current,
        '标准号集合与英文源不一致 EN=' + JSON.stringify(enSet) + ' 现在=' + JSON.stringify(nowSet));
    }
    // 规则 2：标准名不得加注
    if (isPureStandardName(value)) {
      const words = contentWords(current);
      if (words.length) {
        report('R2', locale, key, value, current, '标准名旁多出说明文字 ' + JSON.stringify(words));
      }
    }
    // 规则 3：不得凭空多出数字
    const enDigits = numericTokens(value);
    const extra = [...numericTokens(current)].filter((t) => !enDigits.has(t));
    if (extra.length) {
      report('R3', locale, key, value, current, '出现英文源没有的数字 ' + extra.join(','));
    }
    // 规则 4：不得夹带别处的英文原文
    const currentFlat = flat(current);
    const enFlat = flat(value);
    for (const frag of fragments) {
      if (frag.segments.join('.') === key) continue;
      if (enFlat.includes(frag.norm)) continue;
      if (currentFlat.includes(frag.norm)) {
        report('R4', locale, key, value, current,
          '夹带英文源其它位置的原文片段 ' + JSON.stringify(frag.norm.slice(0, 40)));
        break;
      }
    }
    // 规则 5：自然语言必须翻译
    if (locale !== 'en' && !PATH_LIKE.test(value) && !isPureStandardName(value) &&
        current === value && /[a-z]/.test(value)) {
      report('R5', locale, key, value, current, '与英文源逐字相同（未翻译）');
    }
  }
}

if (REPORT) writeFileSync(REPORT, rows.join('\n'), 'utf8');

if (problems.length) {
  console.error('❌ 认证声明守卫未通过（' + problems.length + ' 处）');
  for (const p of problems.slice(0, 40)) console.error('   · ' + p);
  if (problems.length > 40) console.error('   … 其余 ' + (problems.length - 40) + ' 处');
  process.exit(1);
}

console.log(
  '✅ 认证声明守卫通过：' + files.length + ' 个语言包、' + scopeKeys.length +
    ' 个认证声明键（' + checked + ' 个值），与英文源逐字对齐、无多出数字、无夹带文案'
);
