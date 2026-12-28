#!/usr/bin/env node
/**
 * 色彩主题源级守卫（v2）—— 跑在构建链第 1 位，1–2 秒内失败
 *
 * 唯一事实源：src/styles/tokens.css 的原语层 --color-*（hex）与配对通道 --rgb-*。
 *
 * 检查的 8 条规则（任一命中即 exit 1，报文件、行号、上下文）：
 *   R1 非 SVG 表现属性的 hex 一律为 0（连色板内 hex 也不许直接写进组件 CSS/内联 style —— 必须写令牌）。
 *      正则不误伤 CSS id 选择器（负向前瞻排除 #back-to-top 之类）；3 位 hex 归一为 6 位再比对。
 *   R2 SVG 表现属性（fill/stroke/stop-color/flood-color）里的 hex 必须属于色板。
 *      注意：v1 对这一类无条件放行，色板外 hex 写进 fill 也能过；v2 堵住该漏洞。
 *      4/8 位带 alpha 的 hex 一律不允许（避免用色板 RGB + 私货 alpha 绕过）。
 *   R3 数字通道的 rgb()/rgba()/hsl()/hsla() 字面量为 0（只允许 tokens.css 或
 *      rgb(var(--rgb-*) / α) 这类令牌通道引用）。SVG 表现属性若需半透明色，用 style="fill: rgb(var(...))"。
 *   R4 禁止 Tailwind 默认色族类（sky/violet/purple/fuchsia/pink/rose/indigo/blue/cyan/emerald/green/red/
 *      amber/yellow/orange/lime/teal/slate）出现在类名里。它们不在 tailwind.config 白名单中，
 *      不拦截会造成「写了类名却静默无样式」。
 *   R5 禁止已删除的 brand 别名子键类（brand-blue-* / brand-primary* / brand-bright-* / brand-cream-*）。
 *   R6 禁止对 ishine-* 语义类使用 / 透明度修饰符（如 bg-ishine-surface-brand/20）：
 *      Tailwind 3.3 对 var() 颜色带斜杠修饰符会静默丢类。请改用已定义的玻璃/遮罩/薄纱语义令牌。
 *   R7 所有 var(--color-*) 与 var(--ishine-*) 引用必须在 tokens.css 中有定义（防死引用静默退回 initial）。
 *   R8 tailwind.config.mjs 中不允许直接出现 hex 色值（配置只引用令牌与 --rgb-* 通道）。
 *
 * 用法：
 *   node scripts/check-theme-tokens.mjs              # 正常守卫（扫描真实 src/）
 *   node scripts/check-theme-tokens.mjs <fixtureDir> # 自测模式（仍用真实 tokens.css 作色板，扫指定目录）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOKENS_FILE = path.join(ROOT, 'src', 'styles', 'tokens.css');
const TAILWIND_FILE = path.join(ROOT, 'tailwind.config.mjs');
const SRC = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'src');

const SCAN_EXT = new Set(['.astro', '.css', '.mdx', '.tsx', '.ts', '.js']);
const SKIP_DIR = new Set(['node_modules', 'dist', '.astro']);

const hexRe = /#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])/g;
const numericFuncRe = /\b(?:rgba?|hsla?)\(\s*[\d.]/gi;

/** 3 位补齐为 6 位、统一小写；返回 null 表示非 3/6 位（如带 alpha 的 4/8 位） */
function normalizeHex6(raw) {
  let h = raw.slice(1).toLowerCase();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6) return null;
  return '#' + h;
}

function hexToRgbParts(hex6) {
  const h = hex6.slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function lineOf(text, offset) {
  let line = 1;
  for (let i = 0; i < offset; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function snippetAt(text, offset) {
  const start = text.lastIndexOf('\n', offset) + 1;
  let end = text.indexOf('\n', offset);
  if (end === -1) end = text.length;
  return text.slice(start, Math.min(end, start + 150)).trim();
}

/** 判断 offset 处的 hex 是否位于本标签内的 SVG 表现属性里（兼容跨行属性） */
function svgAttrNameAt(text, offset) {
  // 回退到最近的标签起点或 '>'，避免跨标签误判
  const winStart = Math.max(0, offset - 1500);
  const window = text.slice(winStart, offset);
  const lastGt = window.lastIndexOf('>');
  const lastLt = window.lastIndexOf('<');
  if (lastGt > lastLt) return null; // 不在未闭合标签内
  const tagFrag = window.slice(lastLt);
  const m = tagFrag.match(/\b(fill|stroke|stop-color|flood-color)\s*=\s*["'][^"']*$/i);
  return m ? m[1].toLowerCase() : null;
}

if (!fs.existsSync(TOKENS_FILE)) {
  console.error('[theme-tokens] 找不到令牌文件：src/styles/tokens.css');
  process.exit(1);
}

// ── 解析 tokens.css 的原语与全部已声明自定义属性 ─────────────────────────
const tokenText = fs.readFileSync(TOKENS_FILE, 'utf8');
const declaredVars = new Set();
const primitiveHexByName = new Map(); // '--color-xxx' -> '#hex6'
const allowedHex = new Set();

for (const m of tokenText.matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g)) {
  const name = m[1];
  const val = m[2].trim();
  declaredVars.add(name);
  if (name.startsWith('--color-')) {
    const hexMatch = val.match(/^#[0-9a-fA-F]{3,6}$/);
    if (hexMatch) {
      const norm = normalizeHex6(val);
      primitiveHexByName.set(name, norm);
      allowedHex.add(norm);
    }
  }
}

if (allowedHex.size < 10) {
  console.error('[theme-tokens] 从 tokens.css 原语层解析出的 hex 太少（' + allowedHex.size + '），拒绝继续以免空集合误判');
  process.exit(1);
}

const errors = [];

// ── 校验 --rgb-* 通道与对应 --color-* 原语 hex 一致 ──────────────────────
let rgbPairCount = 0;
for (const name of declaredVars) {
  if (!name.startsWith('--rgb-')) continue;
  const valMatch = tokenText.match(new RegExp(name + '\\s*:\\s*([^;]+);'));
  const val = valMatch ? valMatch[1].trim() : '';
  const parts = val.split(/\s+/).map(Number);
  const expected = primitiveHexByName.get(name.replace(/^--rgb-/, '--color-'));
  if (!expected || parts.length !== 3 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    errors.push({ file: 'src/styles/tokens.css', line: 1, rule: '通道令牌', msg: name + ' 格式错误或找不到对应原语（值：' + val + '）' });
    continue;
  }
  const expParts = hexToRgbParts(expected);
  if (parts[0] !== expParts[0] || parts[1] !== expParts[1] || parts[2] !== expParts[2]) {
    errors.push({ file: 'src/styles/tokens.css', line: 1, rule: '通道令牌', msg: name + ' (' + parts.join(' ') + ') 与对应 hex ' + expected + ' (' + expParts.join(' ') + ') 不一致' });
  } else {
    rgbPairCount++;
  }
}

// ── 扫描 src/ ──────────────────────────────────────────────────────────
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

const bannedClassRe = /(?:[a-z-]+:)*(?:bg|text|border(?:-[lrtbes])?|from|via|to|ring(?:-offset)?|fill|stroke|outline|decoration|divide|placeholder|accent|caret|shadow)-(?:sky|violet|purple|fuchsia|pink|rose|indigo|blue|cyan|emerald|green|red|amber|yellow|orange|lime|teal|slate)-\d{2,3}(?:\/\d+)?(?![0-9a-zA-Z_-])/g;
const removedBrandRe = /(?:[a-z-]+:)*(?:bg|text|border|from|via|to|ring|decoration)-brand-(?:blue|primary|bright|cream)(?:-[a-z0-9]+)*(?![0-9a-zA-Z_-])/g;
const ishineSlashRe = /(?:[a-z-]+:)*(?:bg|text|border(?:-[lrtbes])?|from|via|to|ring|fill|stroke|outline|decoration|divide|placeholder)-ishine-[a-z0-9-]+\/\d+(?![0-9a-zA-Z_-])/g;
const colorVarRefRe = /var\(\s*(--(?:color|ishine)-[a-z0-9][a-z0-9-]*)\s*[,)]/g;

const files = fs.existsSync(SRC) ? walk(SRC, []) : [];
if (!fs.existsSync(SRC)) {
  console.error('[theme-tokens] 扫描目录不存在：' + SRC);
  process.exit(1);
}

let svgLiteralCount = 0;
let hexCountCss = 0;

for (const file of files) {
  const fileAbs = path.resolve(file);
  if (fileAbs === path.resolve(TOKENS_FILE)) continue; // 令牌文件自己定义色板
  const relFile = path.relative(ROOT, file).split(path.sep).join('/');
  const text = fs.readFileSync(file, 'utf8');

  // R1 + R2 hex
  hexRe.lastIndex = 0;
  let m;
  while ((m = hexRe.exec(text))) {
    const raw = m[0];
    const norm = normalizeHex6(raw);
    const line = lineOf(text, m.index);
    const attr = svgAttrNameAt(text, m.index);
    if (attr) {
      if (!norm || !allowedHex.has(norm)) {
        errors.push({ file: relFile, line, rule: 'SVG色值越界', msg: raw + ' 不在色板原语内（SVG 属性放行仅限色板内色值）' });
      } else {
        svgLiteralCount++;
      }
    } else {
      hexCountCss++;
      errors.push({
        file: relFile,
        line,
        rule: norm ? '硬编码hex' : '非3/6位hex',
        msg: raw + (norm ? (allowedHex.has(norm) ? ' 虽是色板色值，但组件内禁止直接写 hex，请改用语义令牌 var(--ishine-*)' : ' 不在色板内') : ' 请用 6 位令牌色值或 var()'),
      });
    }
  }

  // R3 数字 rgb/rgba/hsl
  numericFuncRe.lastIndex = 0;
  while ((m = numericFuncRe.exec(text))) {
    errors.push({ file: relFile, line: lineOf(text, m.index), rule: '数字颜色函数', msg: '请用令牌 var(--ishine-*) 或 rgb(var(--rgb-*) / α)：' + snippetAt(text, m.index).slice(0, 110) });
  }

  // R4–R6 类名规则（只对含类名的源码文件，不扫纯 CSS 文件里的选择器文本）
  if (!file.endsWith('.css')) {
    for (const [re, label] of [
      [bannedClassRe, '默认Tailwind色族'],
      [removedBrandRe, '已删除brand别名'],
      [ishineSlashRe, 'ishine斜杠修饰符'],
    ]) {
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        errors.push({ file: relFile, line: lineOf(text, m.index), rule: label, msg: m[0] + ' ｜ ' + snippetAt(text, m.index).slice(0, 100) });
      }
    }
  }

  // R7 颜色变量引用必须有定义
  colorVarRefRe.lastIndex = 0;
  while ((m = colorVarRefRe.exec(text))) {
    if (!declaredVars.has(m[1])) {
      errors.push({ file: relFile, line: lineOf(text, m.index), rule: '颜色令牌死引用', msg: m[1] + ' 未在 tokens.css 定义（浏览器会整条丢弃该声明）' });
    }
  }
}

// R8 tailwind.config 不含 hex
if (!process.argv[2] && fs.existsSync(TAILWIND_FILE)) {
  const twText = fs.readFileSync(TAILWIND_FILE, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\r\n]*/g, '');
  hexRe.lastIndex = 0;
  let tm;
  while ((tm = hexRe.exec(twText))) {
    errors.push({ file: 'tailwind.config.mjs', line: lineOf(twText, tm.index), rule: '配置硬编码hex', msg: tm[0] + ' 请引用 var(--ishine-*) 或 rgb(var(--rgb-*) / <alpha-value>)' });
  }
}

if (errors.length) {
  console.error('[theme-tokens] ✗ 色彩规范检查失败（' + errors.length + ' 处）：');
  for (const e of errors.slice(0, 120)) {
    console.error('  ' + e.file + ':' + e.line + '  [' + e.rule + ']  ' + e.msg);
  }
  if (errors.length > 120) console.error('  … 其余 ' + (errors.length - 120) + ' 处省略');
  console.error('\n修法：颜色角色引用 --ishine-* 语义令牌；新色值先加进 src/styles/tokens.css 原语层并写进 docs/COLOR-THEME-SPEC.md。');
  console.error('规范：docs/COLOR-THEME-SPEC.md；故障排查先读 ops/RUNBOOK.md。');
  process.exit(1);
}

console.log('[theme-tokens] ✓ 源级色彩检查通过（原语 hex ' + allowedHex.size + ' 色；校验 --rgb 通道 ' + rgbPairCount + ' 对；SVG 色板内字面量 ' + svgLiteralCount + ' 处；非 SVG 硬编码 hex / 数字 rgba / 越界 Tailwind 类 / 死引用 = 0）');
