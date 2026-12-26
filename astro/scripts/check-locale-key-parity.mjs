#!/usr/bin/env node
/**
 * 语言包键位对齐守卫（2026-12-25 业主裁定）。
 *
 * 背景：2026 年 12 月新增的三个服务页（compliance-handover / new-category-entry /
 * no-moq）以及 B2B 条，只写进了 en.json。21 个语种没有这些键，页面于是静默回退成
 * 英文——整页英文的服务页就是这样来的。之前没有任何守卫查这件事，所以它能一直躺着。
 *
 * 规则：每个语种的键集合必须与 en.json 完全一致——不缺、也不多。
 *   · 缺键 = 该语种页面回退成英文（2026-12-25 实测：每语种 132~140 个）
 *   · 多键 = 英文侧没有，多半是改键名时漏删
 *
 * 用法：node scripts/check-locale-key-parity.mjs（只读源文件，秒级）
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MESSAGES = process.env.LOCALE_MESSAGES_DIR || path.join(ROOT, 'messages');

const flat = (obj, prefix = '', out = new Map()) => {
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) flat(v, prefix ? prefix + '.' + k : k, out);
  } else out.set(prefix, obj);
  return out;
};

const en = flat(JSON.parse(readFileSync(path.join(MESSAGES, 'en.json'), 'utf8')));
const locales = readdirSync(MESSAGES)
  .filter((f) => f.endsWith('.json') && f !== 'en.json')
  .map((f) => f.replace(/\.json$/, ''))
  .sort();

const problems = [];
for (const locale of locales) {
  const msg = flat(JSON.parse(readFileSync(path.join(MESSAGES, locale + '.json'), 'utf8')));
  for (const k of en.keys()) if (!msg.has(k)) problems.push(locale + ': 缺 ' + k + '（页面会回退成英文）');
  for (const k of msg.keys()) if (!en.has(k)) problems.push(locale + ': 多 ' + k + '（英文侧没有这个键）');
}

if (problems.length) {
  console.error('❌ 语言包键位对齐未通过（' + problems.length + ' 项）');
  for (const p of problems.slice(0, 30)) console.error('   · ' + p);
  if (problems.length > 30) console.error('   … 其余 ' + (problems.length - 30) + ' 项');
  process.exit(1);
}
console.log('✅ 键位对齐：' + locales.length + ' 个语种与英文键集合完全一致（' + en.size + ' 个键）');
