#!/usr/bin/env node
/**
 * 独立页面的设计令牌守卫
 *
 * 背景（2026-12-14）：meet-the-team 与 4 个 services 页绕过 BaseLayout，样式里
 * 有 100+ 处 var(--color-*) / var(--max-w-page)，但令牌只在 global.css 的 :root 里，
 * 这些页面不加载 global.css。浏览器对未定义的 var() 会整条丢掉声明，于是页面按
 * initial 值渲染：统计数字变成黑字压在深色卡片上（实测 1.01:1，等于不可见），
 * 页脚丢掉深色底。构建不会报错，axe 不做全站扫描也不会报错 —— 只有人看图才发现。
 *
 * 现在令牌来自 src/styles/tokens.css，由这 6 个页面各自内联。本守卫检查构建产物里
 * 这 6 个页面的 HTML 是否真的带上了令牌块，防止下次复制页面时漏掉。
 *
 * 用法：node scripts/check-page-tokens.mjs（构建链里跑，读 astro/dist）
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.join(process.cwd(), 'dist');

// 绕过 BaseLayout、自己内联令牌的页面（新增同类页面时把产物路径加到这里）
// 2026-12-27 补入 marketplace.html：它同样绕过 BaseLayout 且此前从未内联令牌块，
// 页脚的 var(--color-black) 底色与 var(--ishine-*) 文字全部失效（实测页脚浅灰字压白底）。
const PAGES = [
  'index.html',
  'marketplace.html',
  'meet-the-team.html',
  'services/build-a-new-ipl.html',
  'services/find-a-technology-partner.html',
  'services/maintain-or-fix-ipl-project.html',
  'services/private-label.html',
];

// 只查两个代表性令牌：颜色与版心。缺任何一个，说明整块令牌都没内联。
const REQUIRED = ['--color-white:', '--color-primary:', '--max-w-page:'];

let bad = 0;
for (const rel of PAGES) {
  const file = path.join(DIST, rel);
  if (!fs.existsSync(file)) {
    console.error(`[page-tokens] ✗ 找不到产物：dist/${rel}`);
    bad++;
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  const missing = REQUIRED.filter((token) => !html.includes(token));
  if (missing.length) {
    console.error(`[page-tokens] ✗ dist/${rel} 没有内联令牌（缺 ${missing.join(', ')}）`);
    console.error('    这页绕过了 BaseLayout，必须在 head 里加 <style is:inline set:html={tokensCss} />。');
    bad++;
  }
}

if (bad) {
  console.error(`\n[page-tokens] 失败：${bad} 个页面缺令牌。令牌缺失不会有任何报错，只会让页面颜色悄悄退回 initial 值。`);
  process.exit(1);
}
console.log(`[page-tokens] ✓ ${PAGES.length} 个独立页面都已内联设计令牌`);
