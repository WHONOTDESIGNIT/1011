#!/usr/bin/env node
/**
 * 色彩主题产物守卫：检查 astro build 编译出的外部 CSS 里的 hex 100% 属于色板
 *
 * 为什么需要它（2026-12-27 v2 基线实证）：
 *   v1 的源级 hex 守卫已经全绿（src 内 0 越界 hex），但产物 dist 的 15 个外部 .css 里
 *   仍输出 33 个色板外 hex —— 全部来自 Tailwind 默认色板类（violet-700 → #6d28d9、
 *   sky-600 → #0284c7、规范禁用的 sky-700 → #0369a1 等）与任意值类。
 *   源级守卫现在已封住这些类名；本守卫作为第二道防线检查编译结果本身，
 *   即使将来有第三方 CSS、动态拼接类名或其它构建路径漏入色板外 hex，也会在构建中失败。
 *
 * 为什么只扫外部 .css 而不全量扫 4,693 个 HTML 的内联 style：
 *   · 内联 <style> 的内容只有两个来源：tokens.css 本身（事实源）与 src/ 下的组件样式
 *     （源级守卫已保证其中除 SVG 色板内字面量外无任何 hex）；
 *   · Tailwind 编译色板泄漏的出口就是外部 CSS bundle；
 *   · 实测全量读 GB 级 HTML 要 120 秒以上，而扫 15 个外部 CSS 文件不到 2 秒。
 *
 * 位置：接在 `astro build` 之后立即执行（不必等 flatten-html 与后续内容守卫）。
 *
 * 用法：
 *   node scripts/check-built-colors.mjs              # 检查真实 dist/
 *   node scripts/check-built-colors.mjs <fixtureDir> # 自测模式：检查指定目录下的 .css
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOKENS_FILE = path.join(ROOT, 'src', 'styles', 'tokens.css');
const DIST = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'dist');

function normalizeHex6(raw) {
  let h = raw.slice(1).toLowerCase();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6) return null;
  return '#' + h;
}

const tokenText = fs.readFileSync(TOKENS_FILE, 'utf8');
const allowedHex = new Set();
for (const m of tokenText.matchAll(/--color-[a-zA-Z0-9-]+\s*:\s*(#[0-9a-fA-F]{3,6})\s*;/g)) {
  const norm = normalizeHex6(m[1]);
  if (norm) allowedHex.add(norm);
}
if (allowedHex.size < 10) {
  console.error('[built-colors] 色板原语解析异常（' + allowedHex.size + ' 色），拒绝继续');
  process.exit(1);
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (entry.name.endsWith('.css')) out.push(p);
  }
  return out;
}

const cssFiles = walk(DIST);
if (cssFiles.length === 0) {
  console.error('[built-colors] 找不到外部 CSS 产物：' + DIST + '（请先跑 astro build，参考 ops/RUNBOOK.md §1）');
  process.exit(1);
}

const hexRe = /#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])/g;
const bad = [];
let totalHexOcc = 0;

for (const file of cssFiles) {
  // 去掉注释后检查，避免注释里的示例 hex 误报
  const raw = fs.readFileSync(file, 'utf8');
  const css = raw.replace(/\/\*[\s\S]*?\*\//g, '');
  hexRe.lastIndex = 0;
  let m;
  while ((m = hexRe.exec(css))) {
    totalHexOcc++;
    const lower = m[0].toLowerCase();
    // #0000 / #00000000 是 alpha=00 的完全透明占位符（Tailwind box-shadow/ring 的 `0 0 #0000` 兜底），
    // 等价于 transparent 关键字、不渲染任何颜色。仅 alpha 两位全为 00 放行；alpha 非 0 的 4/8 位 hex 照拦。
    if (lower === '#0000' || lower === '#00000000') continue;
    const norm = normalizeHex6(m[0]);
    if (!norm || !allowedHex.has(norm)) {
      const ctxStart = Math.max(0, m.index - 90);
      bad.push({
        file: path.relative(DIST, file).split(path.sep).join('/'),
        hex: m[0],
        ctx: css.slice(ctxStart, Math.min(css.length, m.index + 60)).replace(/\s+/g, ' '),
      });
    }
  }
}

if (bad.length) {
  console.error('[built-colors] ✗ 编译产物 CSS 中出现色板外 hex（共 ' + bad.length + ' 处）：');
  for (const b of bad.slice(0, 60)) {
    console.error('  ' + b.file + '  ' + b.hex + '  …' + b.ctx + '…');
  }
  console.error('\n常见原因：源码里写了未映射的 Tailwind 默认色类、第三方 CSS 自带色值、或 hex 带 8 位 alpha。');
  console.error('按规范第 6/8 节收口到令牌；先读 ops/RUNBOOK.md，不要为通过守卫放宽守卫。');
  process.exit(1);
}

console.log('[built-colors] ✓ ' + cssFiles.length + ' 个产物 CSS 的 ' + totalHexOcc + ' 处 hex 字面量全部在色板内（允许原语 ' + allowedHex.size + ' 色，越界 = 0）');
