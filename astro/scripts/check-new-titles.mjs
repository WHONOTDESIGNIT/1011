#!/usr/bin/env node
// check-new-titles.mjs — 推送前的源级标题宽度检查（不需要构建，秒级）
//
// 起因（2026-12-14）：PR #164 的韩/日两篇博客标题**字符数**合格、**显示宽度**越界，
// 合并进 main 后 Netlify 构建被 meta-length 棘轮拦下（标题超标 2867 > 基线 2865）。
// 完整构建要 5–8 分钟，不适合放进 pre-push；本脚本只读源文件。
//
// 判定口径与生产代码同源：优先 import ../src/lib/seo-title.ts（Node 24 可直接跑 TS），
// 拿不到时退回本地镜像并**明确告警** —— 镜像会漂移，漂移正是这次事故的根因。
//
// 只查「本次改动新引入」的越界标题：不设基线、不管存量，
// 因此不会因为历史长标题而误报，也不会因为存量已经很难看就放行新债。
//
// 覆盖范围（勿夸大）：
//   · 精确：astro/src/content/blog/<locale>/<slug>.mdx 的 frontmatter title
//   · 提醒：astro/messages/*.json、astro/src/pages/**、SeoHead.astro、seo-title.ts
//     这些改动会改标题，但源级无法可靠预测 → 只提示去跑完整构建，不拦
//
// 用法：
//   node scripts/check-new-titles.mjs
//   node scripts/check-new-titles.mjs --base origin/main
//   node scripts/check-new-titles.mjs --repo <仓库根>
//   node scripts/check-new-titles.mjs --all        # 扫全部博客（不限本次改动）

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const argOf = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const REPO = resolve(argOf('--repo', join(__dirname, '..', '..')));
const BASE = argOf('--base', 'origin/main');
const ALL = argv.includes('--all');

const TITLE_MIN = 50;
const TITLE_MAX = 60;
const BRAND_SUFFIX = '| iShine';
const BRAND_RE = /ishine/i;

// ── 判定逻辑：优先用生产实现 ────────────────────────────────────────────────
let displayWidth;
let buildFinalTitle;
let usingMirror = false;

function mirrorWidth(s) {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0;
    const wide =
      (c >= 0x1100 && c <= 0x115f) ||
      (c >= 0x2e80 && c <= 0xa4cf) ||
      (c >= 0xac00 && c <= 0xd7a3) ||
      (c >= 0xf900 && c <= 0xfaff) ||
      (c >= 0xfe30 && c <= 0xfe6f) ||
      (c >= 0xff00 && c <= 0xff60) ||
      (c >= 0xffe0 && c <= 0xffe6) ||
      (c >= 0x20000 && c <= 0x3fffd);
    n += wide ? 2 : 1;
  }
  return n;
}
function mirrorFinalTitle(title) {
  if (!title) return '';
  const cleaned = String(title).replace(/\s+/g, ' ').trim();
  if (BRAND_RE.test(cleaned)) return cleaned;
  const candidate = `${cleaned} ${BRAND_SUFFIX}`;
  return mirrorWidth(candidate) <= TITLE_MAX ? candidate : cleaned;
}

try {
  const mod = await import('../src/lib/seo-title.ts');
  displayWidth = mod.displayWidth;
  buildFinalTitle = mod.buildFinalTitle;
  if (typeof displayWidth !== 'function' || typeof buildFinalTitle !== 'function') {
    throw new Error('seo-title.ts 未导出 displayWidth / buildFinalTitle');
  }
} catch (err) {
  usingMirror = true;
  displayWidth = mirrorWidth;
  buildFinalTitle = mirrorFinalTitle;
  console.warn(`⚠ 无法 import src/lib/seo-title.ts（${err.message}），退回本地镜像。`);
  console.warn('  镜像可能与生产实现漂移 —— 漂移正是 2026-12-14 事故的根因，请优先升级 Node。');
}

// ── 取出本次改动的文件 ──────────────────────────────────────────────────────
function changedFiles() {
  if (ALL) return null;
  try {
    const out = execFileSync('git', ['-C', REPO, 'diff', '--name-only', BASE], {
      encoding: 'utf8',
      maxBuffer: 1 << 26,
      // 吞掉 git 自己的提示（如 autocrlf 的 LF/CRLF 警告）：它们与本检查无关，
      // 漏到 stderr 会被调用方（钩子 / CI）当成异常输出。
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  } catch (err) {
    console.warn(`⚠ 无法对比 ${BASE}（${String(err.message).split('\n')[0]}）。`);
    console.warn('  跳过本次改动检查 —— 推送前请手动跑完整构建（npm run build）。');
    process.exit(0);
  }
}

const changed = changedFiles();
const isBlogMdx = (p) => /^astro\/src\/content\/blog\/[^/]+\/[^/]+\.mdx$/.test(p);
const REMINDER_RE = [
  /^astro\/messages\/.*\.json$/,
  /^astro\/src\/pages\//,
  /^astro\/src\/components\/SeoHead\.astro$/,
  /^astro\/src\/lib\/seo-title\.ts$/,
  /^astro\/src\/layouts\//,
];

let targets = [];
if (ALL) {
  const root = join(REPO, 'astro', 'src', 'content', 'blog');
  for (const locale of readdirSync(root)) {
    const dir = join(root, locale);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir)) {
      if (f.endsWith('.mdx')) targets.push(`astro/src/content/blog/${locale}/${f}`);
    }
  }
} else {
  targets = changed.filter(isBlogMdx);
}

function frontmatterTitle(abs) {
  const src = readFileSync(abs, 'utf8');
  const fm = src.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return null;
  const m = fm[1].match(/^title:\s*(.+)$/m);
  if (!m) return null;
  return m[1].trim().replace(/^["']|["']$/g, '');
}

const offenders = [];
let checked = 0;
for (const rel of targets) {
  const abs = join(REPO, rel);
  if (!existsSync(abs)) continue; // 已删除
  const raw = frontmatterTitle(abs);
  if (raw === null) continue;
  checked++;
  const final = buildFinalTitle(raw);
  const w = displayWidth(final);
  if (w < TITLE_MIN || w > TITLE_MAX) {
    offenders.push({ rel, raw, final, w });
  }
}

const reminders = changed ? changed.filter((p) => REMINDER_RE.some((re) => re.test(p))) : [];

console.log(`标题宽度检查：检查 ${checked} 篇博客 frontmatter（基准 ${ALL ? '全部' : BASE}）`);
if (usingMirror) console.log('  （使用本地镜像判定）');

if (offenders.length) {
  console.error('');
  console.error(`❌ ${offenders.length} 篇标题的最终显示宽度越界（目标 ${TITLE_MIN}–${TITLE_MAX}）：`);
  for (const o of offenders.sort((a, b) => b.w - a.w)) {
    const over = o.w > TITLE_MAX;
    const delta = over ? o.w - TITLE_MAX : TITLE_MIN - o.w;
    console.error(`   · ${o.rel}`);
    console.error(`     宽度 ${o.w}（${over ? '超出' : '不足'} ${delta}）  ←  ${o.final}`);
  }
  console.error('');
  console.error('   改短对应 frontmatter 的 title（注意 CJK 记 2 宽），或让标题本身含 iShine 以跳过补尾。');
  process.exit(1);
}

console.log('✅ 本次改动未引入越界标题');

if (reminders.length) {
  console.log('');
  console.log('⚠ 下列改动会影响页面标题，本脚本无法在源级可靠预测：');
  for (const p of reminders.slice(0, 20)) console.log(`   · ${p}`);
  if (reminders.length > 20) console.log(`   … 另有 ${reminders.length - 20} 个`);
  console.log('   推送前请跑完整构建（cd astro; npm run build）确认 meta-length 棘轮未变差。');
}

process.exit(0);
