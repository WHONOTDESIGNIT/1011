#!/usr/bin/env node
/**
 * check-product-positioning-parity.mjs
 *
 * 目的：守住三条「产品定位必须与契约一致」的硬约束。
 * 取证见 docs/claims-evidence.md 的 C-003 / C-004 与契约 src/data/agent-contract.json。
 *
 *   1. Eirene 从未主张敏感肌机型。
 *      契约 instructions 明写 "not a hypersensitive-skin positioning model"。
 *      契约对 Eirene 的 enhancedUvProtection 用词是 "extra protection for delicate skin
 *      during treatment" —— delicate skin（细腻 / 娇嫩）是既有措辞，站点逐字沿用，
 *      不属于敏感肌定位，所以本守卫只拦「敏感肌」的说法，不拦 delicate skin。
 *      同一个字段曾有 9 个语种把 delicate 译成字面的「敏感肌」（de 的 empfindlicher Haut、
 *      id 的 kulit sensitif、ko 的 민감한 피부 等），那属于翻译把「娇嫩」升格成「敏感」，
 *      已改回各语种自己的「娇嫩」用词，本守卫挡住它不再回潮。
 *
 *   2. LED 001A 外观只有黑与白两色。
 *      契约 products[12].colors = ["Black","White"]、
 *      specs.Finish = "Available in Black or White"。
 *      任何语种都必须给出两个颜色，且 finish 文案要同时提到这两个颜色
 *      （按词干比对，允许各语种自己的格变化：cs 的 "Černá" → finish 里的 "černé"）。
 *      旧文案是「白色外壳 + 金色饰边」、colors = ["White / Gold"]，只有一个颜色。
 *
 *   3. SKN003 Pro / SKN003PRO 是不公开的平台编码。
 *      公开编码表只有 8 个（Lumi SKN002、Lumi 2 SKN011、Venus SKN010、Hestia SKN012PRO、
 *      Alpha SKN005、Emerald SKN006、Euno SKN001、Themis SKN004）；
 *      契约 instructions 写 "all other models have platform_code=null (never invent one)"。
 *      站点只能用公开平台名 Helix 指代它，全站不得出现该未公开编码。
 *
 * 用法：node scripts/check-product-positioning-parity.mjs
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const errors = [];
const fail = (file, why, detail) => errors.push({ file, why, detail });

// 各语种「敏感肌」的词干。只收敏感肌含义，不含 delicate skin 这类契约既有措辞。
const SENSITIVE_STEMS = {
  ar: ['الحساسة'],
  cs: ['citliv'],
  de: ['empfindlich'],
  el: ['ευαίσθητ'],
  en: ['sensitive skin', 'hypersensitive'],
  es: ['sensibl'],
  fa: ['حساس'],
  fr: ['sensibl'],
  he: ['רגיש'],
  hi: ['संवेदनशील'],
  id: ['sensitif'],
  it: ['sensibil'],
  ja: ['敏感肌'],
  ko: ['민감한'],
  nl: ['gevoelig'],
  pl: ['wrażliw'],
  'pt-BR': ['sensív'],
  'pt-PT': ['sensív'],
  ro: ['sensibil'],
  ru: ['чувствит'],
  th: ['แพ้ง่าย'],
  tr: ['hassas'],
  vi: ['nhạy cảm'],
};

const MSG_DIR = join(ROOT, 'messages');
const locales = readdirSync(MSG_DIR).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));

function collectStrings(node, path, out) {
  if (typeof node === 'string') { out.push({ path, value: node }); return out; }
  if (Array.isArray(node)) { node.forEach((v, i) => collectStrings(v, `${path}[${i}]`, out)); return out; }
  if (node && typeof node === 'object') {
    for (const k of Object.keys(node)) collectStrings(node[k], path ? `${path}.${k}` : k, out);
  }
  return out;
}

// 词干比对：取前 3 个字符，允许各语种自己的格 / 阴阳性变化
// （cs 的 "Bílá" → finish 里的 "bílé"，ru 的 "Белый" → "белом"）。
function stem(word) {
  const w = word.toLowerCase();
  return w.length <= 3 ? w : w.slice(0, 3);
}

function mentions(text, word) {
  const s = stem(word);
  return text.toLowerCase().includes(s);
}

// ---- 规则 1 / 2：逐语种的产品块 ----
for (const locale of locales) {
  const file = join(MSG_DIR, `${locale}.json`);
  const rel = relative(ROOT, file);
  const json = JSON.parse(readFileSync(file, 'utf8'));
  const stems = SENSITIVE_STEMS[locale] || [];

  const eirene = json.productDetail?.eirene;
  if (!eirene) {
    fail(rel, 'eirene-block-missing', 'productDetail.eirene 不存在，无法核对定位');
  } else {
    for (const { path, value } of collectStrings(eirene, 'productDetail.eirene', [])) {
      const low = value.toLowerCase();
      for (const t of stems) {
        if (low.includes(t.toLowerCase())) {
          fail(rel, 'eirene-sensitive-skin', `${path} 出现「敏感肌」表述（${t}）：${value.slice(0, 90)}`);
        }
      }
    }
  }

  const led = json.productDetail?.['led-therapy-mask-001a'];
  if (!led) {
    fail(rel, 'led-001a-missing', 'productDetail.led-therapy-mask-001a 不存在');
  } else {
    const colors = led.colors;
    const finish = led.specs?.finish?.value;
    if (!Array.isArray(colors) || colors.length !== 2 || colors.some((c) => typeof c !== 'string' || !c.trim())) {
      fail(rel, 'led-001a-colors', `colors 必须是两个颜色名，实际 ${JSON.stringify(colors)}`);
    } else {
      if (colors[0].includes('/') || colors[1].includes('/')) {
        fail(rel, 'led-001a-colors', `colors 不得是「白 / 金」这种合并写法：${JSON.stringify(colors)}`);
      }
      if (typeof finish !== 'string' || !finish.trim()) {
        fail(rel, 'led-001a-finish', 'specs.finish.value 缺失');
      } else {
        for (const c of colors) {
          if (!mentions(finish, c)) {
            fail(rel, 'led-001a-finish', `finish 文案未提到颜色 ${c}：${finish}`);
          }
        }
      }
    }
  }
}

// ---- 规则 1 的契约侧 ----
const contractPath = join(ROOT, 'src/data/agent-contract.json');
const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
const contractRel = relative(ROOT, contractPath);
const eireneContract = (contract.products || []).find((p) => p.slug === 'eirene');
if (!eireneContract) {
  fail(contractRel, 'contract-eirene-missing', '契约里没有 eirene 条目');
} else {
  for (const { path, value } of collectStrings(eireneContract, 'eirene', [])) {
    const low = value.toLowerCase();
    for (const t of SENSITIVE_STEMS.en) {
      if (low.includes(t.toLowerCase())) {
        fail(contractRel, 'contract-eirene-sensitive-skin', `${path} 出现「敏感肌」表述（${t}）：${value.slice(0, 90)}`);
      }
    }
  }
}
if (!JSON.stringify(contract.instructions || '').includes('hypersensitive-skin positioning model')) {
  fail(contractRel, 'contract-eirene-disclaimer-missing', '契约 instructions 缺「not a hypersensitive-skin positioning model」这句定位声明');
}

// ---- 规则 3：全站不得出现未公开平台编码 ----
const UNPUBLISHED = /SKN003PRO|SKN003 Pro/g;
const SCAN_DIRS = ['messages', 'src', 'public'];
function walk(dir, out = []) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === 'dist' || e.name === '.astro') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(json|mdx|astro|md|txt)$/.test(e.name)) out.push(p);
  }
  return out;
}
for (const dir of SCAN_DIRS) {
  for (const file of walk(join(ROOT, dir))) {
    const raw = readFileSync(file, 'utf8');
    UNPUBLISHED.lastIndex = 0;
    const m = raw.match(UNPUBLISHED);
    if (m) fail(relative(ROOT, file), 'unpublished-platform-code', `出现 ${m.length} 次未公开平台编码（只可用公开平台名 Helix）`);
  }
}

if (errors.length) {
  console.error('✗ 产品定位与契约不一致：');
  for (const e of errors) console.error(`  ${e.file}  [${e.why}]  ${e.detail}`);
  console.error(`\n合计 ${errors.length} 处不一致`);
  process.exit(1);
}

console.log('✅ 产品定位与契约一致：');
console.log(`   Eirene：23 个语种的产品块无「敏感肌」表述，契约定位声明在位；`);
console.log(`   LED 001A：23 个语种均为两个颜色，且 finish 文案同时提到这两个颜色；`);
console.log(`   未公开平台编码（SKN003 Pro / SKN003PRO）：全站 0 处。`);
