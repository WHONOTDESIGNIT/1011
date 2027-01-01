#!/usr/bin/env node
/**
 * check-faq-wiring.mjs
 *
 * 目的：守住「写进语言包的 FAQ 条目必须真的渲染在 /faq 页上」这条约束。
 *
 * 背景：astro/src/pages/faq/index.astro 是逐条显式列举 FAQ 的，
 * 语言包里新增一个 key 不会自动出现在页面上。2026-12-31 复查时发现，
 * PR #198 写进 23 个语种语言包的两条条目（paymentHandlingFees、sampleOrderValueCredit）
 * 从未接线到页面 —— 语言包里有，构建产物里没有，
 * 合同口径因此根本没有披露到买家眼前。
 *
 * 规则：
 *   1. 语言包里 auxPages.faq.categories.<分类>.faqs.<键> 的每一条，
 *      都必须在 src/pages/faq/index.astro 里被引用（正查，逐语种）。
 *   2. 页面引用的每个键，都必须存在于英文语言包（反查，避免写错键名而查不出来）。
 *
 * 用法：node scripts/check-faq-wiring.mjs
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const MSG_DIR = join(ROOT, 'messages');
const PAGE_PATH = join(ROOT, 'src/pages/faq/index.astro');

const errors = [];

const page = readFileSync(PAGE_PATH, 'utf8');
const referenced = new Set();
for (const m of page.matchAll(/auxPages\.faq\.categories\.([A-Za-z0-9]+)\.faqs\.([A-Za-z0-9]+)\./g)) {
  referenced.add(m[1] + '/' + m[2]);
}

const locales = readdirSync(MSG_DIR).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
const en = JSON.parse(readFileSync(join(MSG_DIR, 'en.json'), 'utf8'));
const enCats = en.auxPages?.faq?.categories ?? {};

// 规则 1：逐语种正查 —— 语言包里的每条 FAQ 都必须在页面上接线
for (const locale of locales) {
  const file = join(MSG_DIR, locale + '.json');
  const rel = relative(ROOT, file);
  const json = JSON.parse(readFileSync(file, 'utf8'));
  const cats = json.auxPages?.faq?.categories ?? {};
  for (const [cat, c] of Object.entries(cats)) {
    for (const key of Object.keys(c.faqs ?? {})) {
      if (!referenced.has(cat + '/' + key)) {
        errors.push(rel + '  [faq-not-wired]  auxPages.faq.categories.' + cat + '.faqs.' + key + ' 没有在 src/pages/faq/index.astro 里接线（写了也不会显示）');
      }
    }
  }
}

// 规则 2：反查 —— 页面引用的键必须存在于英文语言包
for (const id of referenced) {
  const idx = id.indexOf('/');
  const cat = id.slice(0, idx);
  const key = id.slice(idx + 1);
  const c = enCats[cat];
  if (!c || !(key in (c.faqs ?? {}))) {
    errors.push('src/pages/faq/index.astro  [faq-key-unknown]  引用了 ' + id + '，但英文语言包里没有这个条目');
  }
}

if (errors.length) {
  console.error('✗ FAQ 条目接线不完整：');
  for (const e of errors) console.error('  ' + e);
  console.error('\n合计 ' + errors.length + ' 处');
  process.exit(1);
}

console.log('✅ FAQ 条目接线完整：');
console.log('   ' + locales.length + ' 个语种语言包里的 FAQ 条目全部在 /faq 页接线；页面引用的键在英文语言包中均存在。');
console.log('   页面接线条目 ' + referenced.size + ' 条。');
