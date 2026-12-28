#!/usr/bin/env node
/**
 * 色彩守卫正反自测（ops/RUNBOOK.md §2 的自动化实现）
 *
 * 在系统临时目录（os.tmpdir()）里构造假 src / 假 dist 样本，验证：
 *   · 合法写法确实放行（exit 0）
 *   · 每一种违规写法确实被拦截（exit 1）
 * 全程不修改真实 src/ 与 dist/，结束后清理临时目录。
 *
 * 用法：cd astro && node scripts/selftest-theme-tokens.mjs
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_SRC = path.join(ROOT, 'scripts', 'check-theme-tokens.mjs');
const CHECK_DIST = path.join(ROOT, 'scripts', 'check-built-colors.mjs');
const CHECK_PAGE = path.join(ROOT, 'scripts', 'check-page-tokens.mjs');

function runNode(script, arg) {
  const r = spawnSync(process.execPath, [script, arg], { cwd: ROOT, encoding: 'utf8' });
  return r.status === null ? 1 : r.status;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ishine-theme-guard-'));
const cases = [];
function test(name, fn, expectExit, runner) {
  try {
    fn();
    const code = runner();
    cases.push({ name, ok: code === expectExit, detail: `期望 exit ${expectExit}，实得 ${code}` });
  } catch (e) {
    cases.push({ name, ok: false, detail: '异常：' + String(e).slice(0, 160) });
  }
}

function writeUnder(dir, relPath, content) {
  const p = path.join(dir, relPath);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content, 'utf8');
}

try {
  // ── A. 源级守卫 check-theme-tokens.mjs ──
  const srcValid = path.join(tmp, 'src-valid');
  writeUnder(srcValid, 'Probe.astro', [
    '<svg viewBox="0 0 10 10"><path fill="#563cfa" d="M0 0h1v1z" /></svg>',
    '<div style="color: var(--ishine-text-brand); fill: rgb(var(--rgb-brand-500) / 0.2)">ok</div>',
    '<style>.a { background: var(--ishine-surface-tint); box-shadow: 0 2px 8px var(--ishine-shadow-color-xs); border-color: rgb(var(--rgb-ink) / 0.2); }</style>',
  ].join('\n'));

  test('源级-合法令牌与SVG色板内字面量放行', () => {}, 0, () => runNode(CHECK_SRC, srcValid));

  const badSrcCases = [
    ['源级-色板外hex拦截', 'Probe.astro', '<style>.a { color: #123456; }</style>'],
    ['源级-色板内hex直接写进CSS也拦截', 'Probe.astro', '<style>.a { color: #563cfa; }</style>'],
    ['源级-3位简写hex色板外拦截', 'Probe.astro', '<style>.a { background: #123; }</style>'],
    ['源级-SVG属性色板外hex拦截(v1漏洞)', 'Probe.astro', '<svg><path fill="#ff0000" d="M0 0h1v1z" /></svg>'],
    ['源级-8位带alpha私货hex拦截', 'Probe.astro', '<style>.a { color: #563cfa80; }</style>'],
    ['源级-数字rgba字面量拦截', 'Probe.astro', '<style>.a { box-shadow: 0 1px 2px rgba(2, 3, 3, 0.08); }</style>'],
    ['源级-Tailwind默认色族类拦截', 'Probe.astro', '<div class="bg-sky-600 text-violet-700">x</div>'],
    ['源级-带变体前缀的禁用类拦截', 'Probe.astro', '<div class="md:hover:bg-emerald-600">x</div>'],
    ['源级-ishine斜杠修饰符拦截', 'Probe.astro', '<div class="bg-ishine-surface-brand/20">x</div>'],
    ['源级-已删除brand别名拦截', 'Probe.astro', '<div class="bg-brand-blue-400">x</div>'],
    ['源级-颜色令牌死引用拦截', 'Probe.astro', '<div style="color: var(--ishine-not-defined)">x</div>'],
    ['源级-CSS文件选择器里id不误伤hex', 'probe.css', '#back-to-top { color: var(--ishine-text-brand); }'],
  ];
  for (const [name, fileName, body] of badSrcCases) {
    const dir = path.join(tmp, 'src-case-' + cases.length);
    test(name, () => writeUnder(dir, fileName, body), 1, () => runNode(CHECK_SRC, dir));
  }
  // 最后一个其实是正样本（id 选择器不误伤）：单独重跑确认 exit 0
  {
    const c = cases.pop();
    const code = runNode(CHECK_SRC, path.join(tmp, 'src-case-' + (cases.length)));
    cases.push({ ...c, ok: code === 0, detail: `id选择器正样本期望 exit 0，实得 ${code}` });
  }

  // ── B. 产物守卫 check-built-colors.mjs ──
  const distValid = path.join(tmp, 'dist-valid');
  test('产物-合法色板hex与var透明引用及#0000透明占位放行', () => {
    writeUnder(distValid, '_astro/a.css', '.a{color:#563CFA;background:var(--ishine-surface-tint);box-shadow:0 0 #0000, 0 0 #00000000;border-color:rgb(var(--rgb-white) / 0.1)} /* #ff0000 注释不算 */');
  }, 0, () => runNode(CHECK_DIST, distValid));

  test('产物-编译后色板外hex拦截(如默认sky-600)', () => {
    writeUnder(distValid, '_astro/a.css', '.bg-sky-600{--tw-bg-opacity:1;background-color:#0284c7}');
  }, 1, () => runNode(CHECK_DIST, distValid));

  test('产物-Tailwind默认ring蓝hex拦截', () => {
    writeUnder(distValid, '_astro/a.css', '.ring{--tw-ring-color:#3b82f6}');
  }, 1, () => runNode(CHECK_DIST, distValid));

  test('产物-4位hex但alpha非零拦截(#0008)', () => {
    writeUnder(distValid, '_astro/a.css', '.a{box-shadow:0 0 #0008}');
  }, 1, () => runNode(CHECK_DIST, distValid));

  test('产物-8位hex带私货alpha拦截(#563cfa80)', () => {
    writeUnder(distValid, '_astro/a.css', '.a{color:#563cfa80}');
  }, 1, () => runNode(CHECK_DIST, distValid));

  // ── C. 独立页守卫 check-page-tokens.mjs（真实源码自动发现 7 页）──
  const pageDist = path.join(tmp, 'dist-pages');
  const pages7 = [
    'index.html',
    'marketplace.html',
    'meet-the-team.html',
    'services/build-a-new-ipl.html',
    'services/find-a-technology-partner.html',
    'services/maintain-or-fix-ipl-project.html',
    'services/private-label.html',
  ];
  const goodHtml = '<html><head><style is:inline>:root{--ishine-surface-page:#f9fafb;--ishine-text-body:#333;--max-w-page:1843px}</style></head><body>ok</body></html>';
  test('独立页-自动发现的7页都有内联令牌则放行', () => {
    for (const relP of pages7) writeUnder(pageDist, relP, goodHtml);
  }, 0, () => runNode(CHECK_PAGE, pageDist));

  test('独立页-任一自动发现页漏内联即拦截(不靠人工名单)', () => {
    writeUnder(pageDist, 'marketplace.html', '<html><head></head><body>missing tokens</body></html>');
  }, 1, () => runNode(CHECK_PAGE, pageDist));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

let failed = 0;
for (const c of cases) {
  console.log((c.ok ? '  ✓ ' : '  ✗ ') + c.name + (c.ok ? '' : '  → ' + c.detail));
  if (!c.ok) failed++;
}
if (failed) {
  console.error(`\n[selftest-theme] ✗ ${failed}/${cases.length} 个用例未达预期`);
  process.exit(1);
}
console.log(`\n[selftest-theme] ✓ 全部 ${cases.length} 个正反用例符合预期（色板外 hex / SVG 漏洞 / 数字 rgba / Tailwind 色族 / 死引用 / 产物越界 / 独立页漏内联均被拦截，合法写法放行）`);
