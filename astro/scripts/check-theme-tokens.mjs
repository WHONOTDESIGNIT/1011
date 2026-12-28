#!/usr/bin/env node
/**
 * 色彩主题守卫：src/ 里不允许再出现色板以外的 hex
 *
 * 背景（2026-12-27）：色彩主题改版前，astro/src 下散落 72 个唯一色值、612 处硬编码，
 * 其中一半以上不在任何声明过的色板里（手搓的薰衣草灰阶、第二套中性灰、Tailwind 天蓝、
 * 两个几乎同色的紫、两个黑）。每一处都是一个独立决策点，且互不知情。
 *
 * 本守卫把「色值只能来自令牌」变成可执行规则：
 *   · 允许集合 = src/styles/tokens.css 里声明的全部 hex（唯一事实源）
 *   · src/ 下任何其它 hex 字面量 → 构建失败，并指出文件、行号、色值
 *
 * 放行规则（两条，都有技术理由）：
 *   1) SVG 表现属性（fill/stroke）里的字面量 —— 浏览器不支持在表现属性里写 var()，
 *      它们必须是令牌值的逐位字面量副本。
 *   2) CSS 声明里的色板内字面量 —— 只统计不拦截（信息项），
 *      但会被单独报数，等下一轮收口。
 *
 * 范围（v1）：只管 hex。rgba()/hsla() 仍散落在渐变与阴影里，见
 * docs/COLOR-THEME-SPEC.md 的「未完成」一节 —— 不在这里假装已经收口。
 *
 * 用法：node scripts/check-theme-tokens.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 路径基于脚本自身位置解析：无论从哪个目录调用，行为一致
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOKENS_FILE = path.join(ROOT, 'src', 'styles', 'tokens.css');
const SRC = path.join(ROOT, 'src');

const SCAN_EXT = new Set(['.astro', '.css', '.mdx', '.tsx', '.ts']);
const SKIP_DIR = new Set(['node_modules', 'dist', '.astro']);

const hexRe = /#[0-9a-fA-F]{3,8}\b/g;
const rgbaRe = /rgba?\(/g;

/** 3 位补齐为 6 位，统一小写 —— #fff 与 #ffffff 必须视为同一个值 */
function normalize(hex) {
  let h = hex.slice(1).toLowerCase();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length === 8) h = h.slice(0, 6); // 8 位带 alpha：只取 RGB 部分
  return '#' + h;
}

if (!fs.existsSync(TOKENS_FILE)) {
  console.error('[theme-tokens] ✗ 找不到令牌文件：src/styles/tokens.css');
  process.exit(1);
}

// ── 允许集合：令牌文件里声明过的所有 hex ────────────────────────────
const tokenText = fs.readFileSync(TOKENS_FILE, 'utf8');
const allowed = new Set();
for (const m of tokenText.match(hexRe) || []) allowed.add(normalize(m));

if (allowed.size === 0) {
  console.error('[theme-tokens] ✗ 令牌文件里没有解析出任何色值，无法建立允许集合');
  process.exit(1);
}

// ── 扫描 src/ ───────────────────────────────────────────────────────
function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIR.has(entry.name)) continue;
      walk(path.join(dir, entry.name), out);
    } else if (SCAN_EXT.has(path.extname(entry.name))) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

/** 判断某个 hex 是否位于 SVG 表现属性（fill="..." / stroke="..."）里 */
function inSvgAttribute(text, offset) {
  const before = text.slice(Math.max(0, offset - 60), offset);
  return /(fill|stroke|stop-color|flood-color)\s*=\s*["'][^"']*$/i.test(before);
}

const files = walk(SRC, []);
const violations = [];
let rgbaCount = 0;
let svgLiteralCount = 0;
let cssLiteralCount = 0;

for (const file of files) {
  if (path.resolve(file) === path.resolve(TOKENS_FILE)) continue; // 令牌文件自己定义色板
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    hexRe.lastIndex = 0;
    let m;
    while ((m = hexRe.exec(line))) {
      const norm = normalize(m[0]);
      if (inSvgAttribute(line, m.index)) {
        svgLiteralCount++;
        continue; // 放行：浏览器不支持表现属性里的 var()
      }
      if (!allowed.has(norm)) {
        violations.push({
          file: path.relative(ROOT, file).split(path.sep).join('/'),
          line: i + 1,
          hex: m[0],
          snippet: line.trim().slice(0, 120),
        });
      } else {
        cssLiteralCount++; // 色板内、但在 CSS 声明里：只报数，不拦截
      }
    }
    rgbaRe.lastIndex = 0;
    while (rgbaRe.exec(line)) rgbaCount++;
  });
}

if (violations.length) {
  console.error('[theme-tokens] ✗ 发现色板以外的硬编码色值：');
  const byFile = new Map();
  for (const v of violations) {
    if (!byFile.has(v.file)) byFile.set(v.file, []);
    byFile.get(v.file).push(v);
  }
  for (const [file, list] of byFile) {
    console.error('\n  ' + file);
    for (const v of list) {
      console.error('    L' + v.line + '  ' + v.hex + '  → ' + v.snippet);
    }
  }
  console.error('\n[theme-tokens] 失败：' + violations.length + ' 处硬编码色值（' + byFile.size + ' 个文件）。');
  console.error('  修法：用令牌替代。要新增色值，先加进 src/styles/tokens.css 的原语层，');
  console.error('        并在 docs/COLOR-THEME-SPEC.md 里写清它的角色与对比度。');
  process.exit(1);
}

console.log('[theme-tokens] ✓ src/ 内无色板外的硬编码色值（允许集合 ' + allowed.size + ' 色）');
console.log('[theme-tokens] ℹ SVG 表现属性字面量 ' + svgLiteralCount + ' 处（技术性放行）；CSS 声明里的色板内字面量 ' + cssLiteralCount + ' 处（待收口）');
if (rgbaCount) {
  console.log('[theme-tokens] ℹ rgba()/rgb() 字面量仍有 ' + rgbaCount + ' 处（渐变与阴影，v1 不拦截，见规范「未完成」一节）');
}
