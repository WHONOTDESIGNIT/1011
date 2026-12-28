#!/usr/bin/env node
/**
 * 独立页面的设计令牌守卫（v2：源码自动发现，不再靠手工维护名单）
 *
 * 背景（2026-12-14 与 2026-12-27 两次静默退化）：
 *   绕过 BaseLayout 的页面不加载 global.css，而 global.css 又是延迟加载的。
 *   它们必须自己在 <head> 里 <style is:inline set:html={tokensCss} /> 内联令牌。
 *   一旦漏内联，页面上的 var(--color-*) / var(--ishine-*) 会被浏览器整条丢弃，
 *   统计数字白字变黑压深底、页脚浅灰压白（实测 1.01:1 / 2.08:1），构建却全绿。
 *
 * v1 的教训：守卫里手写 PAGES 路径名单，后来新建的 marketplace 页没加进名单就漏检了。
 * v2 修法：直接从 src/pages 里找「不渲染 <BaseLayout 标签」的 .astro 路由页
 *   （注释里出现 BaseLayout 字样不会误判），按 flatten-html 规则映射到 dist 的 .html，
 *   检查产物 HTML 真的内联了令牌块（用 --ishine-surface-page: / --ishine-text-body: / --max-w-page: 作标记）。
 *   同时设 MIN_EXPECTED = 7 下限，防止规则写错导致 0 页空转通过。
 *
 * 用法：node scripts/check-page-tokens.mjs [可选 dist 目录]（在构建链里跑）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_PAGES = path.join(ROOT, 'src', 'pages');
const DIST = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'dist');
const MIN_EXPECTED = 7;

// 只查三个代表性令牌：两个语义色（含 --ishine- 语义块标记）与版心。缺任何一个都说明内联块没生效。
const REQUIRED = ['--ishine-surface-page:', '--ishine-text-body:', '--max-w-page:'];

function walkPages(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walkPages(p, out);
    else if (entry.isFile() && entry.name.endsWith('.astro')) out.push(p);
  }
  return out;
}

/** 对应 flatten-html.mjs：foo/index.astro → foo.html；index.astro → index.html */
function expectedDistRel(pageAbs) {
  let rel = path.relative(SRC_PAGES, pageAbs).split(path.sep).join('/');
  rel = rel.replace(/\.astro$/, '');
  if (rel === 'index') return 'index.html';
  if (rel.endsWith('/index')) rel = rel.slice(0, -'/index'.length);
  return rel + '.html';
}

const standalone = [];
for (const file of walkPages(SRC_PAGES)) {
  const text = fs.readFileSync(file, 'utf8');
  if (/<BaseLayout[\s/>]/.test(text)) continue; // 渲染 BaseLayout 的页面由布局负责内联
  if (/\[/.test(path.basename(file))) {
    // 动态路由若绕过 BaseLayout，按源码无法枚举唯一 HTML 产物路径，直接报错提示显式接入 BaseLayout 或扩展守卫
    console.error(`[page-tokens] ✗ 动态路由绕过了 BaseLayout，无法自动映射单一 HTML：${path.relative(ROOT, file)}`);
    console.error('    请改用 BaseLayout，或在 check-page-tokens.mjs 中补充其产物路径检查逻辑。');
    process.exit(1);
  }
  standalone.push({ src: file, distRel: expectedDistRel(file) });
}

if (standalone.length < MIN_EXPECTED) {
  console.error(`[page-tokens] ✗ 只发现 ${standalone.length} 个独立页（预期至少 ${MIN_EXPECTED} 个）。`);
  console.error('    若是有意把某独立页迁回 BaseLayout，请同步下调本守卫的 MIN_EXPECTED 下限并确认其余页已内联令牌。');
  process.exit(1);
}

let bad = 0;
const checked = [];
for (const item of standalone) {
  const file = path.join(DIST, item.distRel);
  const srcRel = path.relative(ROOT, item.src).split(path.sep).join('/');
  if (!fs.existsSync(file)) {
    console.error(`[page-tokens] ✗ 找不到独立页产物：${srcRel} 应对应 ${item.distRel}`);
    bad++;
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  // 只看 <style> 标签内的内联样式块，避免正文文本碰巧包含字符串而误判
  const inlineCss = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  const missing = REQUIRED.filter((token) => !inlineCss.includes(token));
  if (missing.length) {
    console.error(`[page-tokens] ✗ ${item.distRel}（源 ${srcRel}）没有内联设计令牌（缺 ${missing.join(', ')}）`);
    console.error('    修法：frontmatter 加 import tokensCss from \'../styles/tokens.css?raw\'（按深度调整路径），');
    console.error('    并在 <head> 加 <style is:inline set:html={tokensCss} />。');
    bad++;
    continue;
  }
  checked.push(item.distRel);
}

if (bad) {
  console.error(`\n[page-tokens] 失败：${bad} 个独立页面缺内联令牌。令牌缺失不会让构建报错，只会让页面颜色静默退回 initial 值。`);
  process.exit(1);
}
console.log(`[page-tokens] ✓ 源码自动发现的 ${checked.length} 个独立页面全部已内联设计令牌（${checked.join('、')}）`);
