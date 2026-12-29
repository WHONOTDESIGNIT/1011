#!/usr/bin/env node
/**
 * check-llms.mjs — llms.txt 与 llms-full.txt 站内链接健康守护脚本
 *
 * 每次构建/部署时执行，校验 llms.txt 与 llms-full.txt 中全部主域链接：
 *   1. 不得包含 /en/ 前缀（英文站以根路径提供服务，/en/ 会 100% 404）
 *   2. 落地 URL 一律无结尾斜杠（根路径 https://iplmanufacturer.com 除外）
 *   3. 链接指向的路径必须存在于构建产物 dist/ 中（兼容 flatten-html 的 foo.html）
 *
 * 任一校验失败则以非零退出码终止构建（fail-safe 防护）。
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST_PATH = join(ROOT, 'dist');
const FILES = [
  { label: 'public/llms.txt', path: join(ROOT, 'public', 'llms.txt'), required: true },
  { label: 'dist/llms-full.txt', path: join(DIST_PATH, 'llms-full.txt'), required: true },
];

const SITE_ORIGIN = 'https://iplmanufacturer.com';
const ALWAYS_OK_PATHS = new Set(['', '/', '/sitemap.xml', '/robots.txt', '/favicon.ico', '/favicon.png']);

let failed = false;
let totalLinks = 0;

for (const f of FILES) {
  if (!existsSync(f.path)) {
    console.error(`[llms-check] ✗ 缺少 ${f.label}（${f.required ? '构建链应先运行 llms 生成器' : ''}）`);
    failed = true;
    continue;
  }
  const text = readFileSync(f.path, 'utf8');
  const urls = [...text.matchAll(/https:\/\/iplmanufacturer\.com(?:\/[^\s)"'<>,\]]*)?/g)].map((m) => m[0]);
  if (!urls.length) {
    console.error(`[llms-check] ✗ ${f.label} 未找到任何主域链接`);
    failed = true;
    continue;
  }
  const seen = new Set();
  for (const rawUrl of urls) {
    const cleaned = rawUrl.replace(/[.,;:!?]+$/, '');
    let u;
    try {
      u = new URL(cleaned);
    } catch {
      console.error(`  ✗ ${f.label} 非法 URL：${rawUrl}`);
      failed = true;
      continue;
    }
    const path = u.pathname;
    const key = `${path}${u.search}`;
    if (path.startsWith('/en/') || path === '/en') {
      console.error(`  ✗ ${f.label} 链接含 /en/ 前缀：${cleaned}`);
      failed = true;
    }
    if (path.length > 1 && path.endsWith('/')) {
      console.error(`  ✗ ${f.label} 链接结尾带斜杠：${cleaned}`);
      failed = true;
    }
    if (!seen.has(key)) {
      seen.add(key);
      totalLinks++;
      const rel = path.replace(/^\/+/, '');
      if (!ALWAYS_OK_PATHS.has(path) && rel) {
        const ok = existsSync(join(DIST_PATH, rel))
          || existsSync(join(DIST_PATH, `${rel}.html`))
          || existsSync(join(DIST_PATH, rel, 'index.html'));
        if (!ok) {
          console.error(`  ✗ ${f.label} 链接指向构建产物中不存在的页面：${cleaned}`);
          failed = true;
        }
      }
    }
  }
}

if (failed) {
  console.error('[llms-check] 检测到链接或文件问题，请修正生成器后重新构建。');
  process.exit(1);
}
console.log(`[llms-check] ✓ llms.txt 与 llms-full.txt 全部主域链接通过校验（无 /en/、无尾斜杠、产物存在；去重后 ${totalLinks} 个路径）。`);
