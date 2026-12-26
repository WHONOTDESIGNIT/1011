#!/usr/bin/env node
/**
 * 本地化页面 meta 守卫：标题或描述仍与英文版完全相同 = 没翻译。
 *
 * 背景（2026-12-15）：15 个产品页的 productDetail.<slug>.meta.* 与
 * compliance-handover / new-category-entry 两个服务页的 meta.* 在 21 个语种里
 * 全部缺失，t()/tMaybe() 静默回退到英文 —— 正文翻译了，<title> 与 meta description
 * 却还是英文。构建全绿、没有任何报错。另有一个安静的例子：es 语种的分类页描述
 * 因为模板 map 用了 'es' 而 locale 是 'es-ES'，21 个页面一直回退英文。
 *
 * 规则：逐页比较「本地化页 vs 对应英文页」的 <title> 与 meta description，
 * 任一相同即判为未翻译并失败。跳过 404（英文硬编码、noindex，不在本次范围）。
 *
 * 用法：node scripts/check-i18n-meta.mjs（构建链里跑，读 astro/dist）
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.join(process.cwd(), 'dist');
const LOCALES = ['tr','ro','ar','es','fr','ru','he','fa','el','pt-br','pt-pt','nl','id','th','pl','ja','ko','cs','vi','de','it','hi'];
const SKIP = new Set(['404.html']);

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== '_astro') walk(p, acc); }
    else if (e.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}
const meta = (html) => ({
  t: (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').trim(),
  d: (/<meta[^>]+name="description"[^>]+content="([^"]*)"/i.exec(html)?.[1] ?? '').trim(),
});

const files = walk(DIST).map((f) => path.relative(DIST, f).replace(/\\/g, '/'));
const set = new Set(files);
const read = (rel) => meta(fs.readFileSync(path.join(DIST, rel), 'utf8'));

let checked = 0;
const bad = [];
for (const loc of LOCALES) {
  for (const rel of files) {
    const prefix = loc + '/';
    if (!rel.startsWith(prefix) || SKIP.has(rel)) continue;
    const enRel = rel.slice(prefix.length);
    if (SKIP.has(enRel)) continue;
    if (!set.has(enRel)) continue;
    checked++;
    const a = read(rel);
    const b = read(enRel);
    if ((a.t && a.t === b.t) || (a.d && a.d === b.d)) bad.push(`${loc}/${enRel}`);
  }
}

if (bad.length) {
  console.error(`[i18n-meta] ✗ ${bad.length} 个本地化页面的 title / meta description 仍是英文（已检查 ${checked} 页）：`);
  for (const b of bad.slice(0, 30)) console.error('  · ' + b);
  if (bad.length > 30) console.error(`  … 另有 ${bad.length - 30} 条`);
  console.error('\n修法：在 astro/messages/<locale>.json 补对应 meta.title / meta.description 的译文，不要改英文基准。');
  process.exit(1);
}
console.log(`[i18n-meta] ✓ ${checked} 个本地化页面的 title 与 meta description 均已本地化`);
