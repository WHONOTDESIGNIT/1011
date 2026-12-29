#!/usr/bin/env node
/**
 * check-llms-format.mjs — llms.txt 标准格式 + llms-full.txt 体量与契约卫生守卫
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASTRO = join(HERE, '..');
const llmsPath = join(ASTRO, 'public', 'llms.txt');
const fullPath = join(ASTRO, 'dist', 'llms-full.txt');
const contract = JSON.parse(readFileSync(join(ASTRO, 'src', 'data', 'agent-contract.json'), 'utf8'));
const MCP_ENDPOINT = (process.env.MCP_PUBLIC_ENDPOINT || contract.mcpEndpoint).replace(/\/+$/, '');

const problems = [];
const llms = readFileSync(llmsPath, 'utf8');

const h1s = llms.split(/\r?\n/).filter((l) => /^# /.test(l));
if (h1s.length !== 1 || !llms.startsWith('# ')) problems.push(`llms.txt 必须且只能有 1 个一级标题且在首行（当前 ${h1s.length} 个）`);
if (!/^> .+/m.test(llms)) problems.push('llms.txt 缺少 blockquote 摘要');
if (/^#{3,}\s/m.test(llms)) problems.push('llms.txt 不得使用 H3 及更深标题（应统一 H2 分节）');

const linkRe = /\[[^\]]+\]\((https?:\/\/[^)\s]+)\)/g;
const mdLinks = [...llms.matchAll(linkRe)].map((m) => m[1]);
if (mdLinks.length < 60) problems.push(`llms.txt 链接数过少（${mdLinks.length} < 60）`);
const seen = new Set();
for (const u of mdLinks) {
  if (seen.has(u)) problems.push(`llms.txt 出现重复链接 URL：${u}`);
  seen.add(u);
}
const withoutMdLinks = llms.replace(linkRe, '');
if (/https?:\/\//.test(withoutMdLinks)) problems.push('llms.txt 存在裸 URL（URL 应放在 markdown 链接括号内）');

for (const requiredUrl of [
  'https://iplmanufacturer.com/llms-full.txt',
  'https://iplmanufacturer.com/supplier.json',
  'https://iplmanufacturer.com/.well-known/ard.json',
  'https://iplmanufacturer.com/.well-known/mcp/server-card.json',
  MCP_ENDPOINT,
]) {
  if (!mdLinks.includes(requiredUrl)) problems.push(`llms.txt 缺少关键入口链接：${requiredUrl}`);
}

for (const p of contract.products) {
  const u = (p.product_url || '').replace(/\/+$/, '');
  if (u && !mdLinks.includes(u)) problems.push(`llms.txt 缺少产品链接：${u}`);
}

const FORBIDDEN = ['Golden', 'Fitzpatrick I–V', '15%–25%', '15%-25%', '>2%'];
const GOLDEN_RE = /golden\s*luxury/i;
const FUZZY_PRICE_RE = /\$\s?\d+(?:\.\d+)?\s*(?:~|–|—)\s*\$?\s?\d+(?:\.\d+)?/;
const FDA_POSITIVE_CLAIM_RE = /\b(?:is|are|was|were|been)\s+FDA\s+approved\b/i;

for (const bad of FORBIDDEN) {
  if (llms.includes(bad)) problems.push(`llms.txt 含禁用词：${bad}`);
}
if (GOLDEN_RE.test(llms)) problems.push('llms.txt 含退役旧型号名');
if (FUZZY_PRICE_RE.test(llms)) problems.push('llms.txt 含模糊 $ 出厂价格区间');
for (const must of ['indicative unit-price range', 'K222537', 'SKN005', 'SKN010', '深圳市爱诗恩科技有限公司']) {
  if (!llms.includes(must)) problems.push(`llms.txt 缺少必需口径或公开编码：${must}`);
}

if (!existsSync(fullPath)) {
  problems.push('dist/llms-full.txt 不存在（generate-llms-full.mjs 需在 flatten-html 后运行）');
} else {
  const full = readFileSync(fullPath, 'utf8');
  const bytes = Buffer.byteLength(full, 'utf8');
  if (bytes < 80000 || bytes > 500000) problems.push(`llms-full.txt 体量 ${bytes} 不在 80KB–500KB 可控区间`);
  for (const bad of FORBIDDEN) {
    if (full.includes(bad)) problems.push(`llms-full.txt 含禁用词：${bad}`);
  }
  if (GOLDEN_RE.test(full)) problems.push('llms-full.txt 含退役旧型号名');
  if (FUZZY_PRICE_RE.test(full)) problems.push('llms-full.txt 含模糊 $ 出厂价格区间');
  if (FDA_POSITIVE_CLAIM_RE.test(full)) problems.push('llms-full.txt 含肯定式 FDA approved 表述');
  if (/<script|<\/div>/i.test(full)) problems.push('llms-full.txt 混入 HTML 标签');
  if (!full.includes('## Part 1 — Capability Contract') || !full.includes('## Part 2 — Full Public Product Specification Cards')) {
    problems.push('llms-full.txt 缺少契约或产品规格卡主章节');
  }
  for (const p of contract.products) {
    if (!full.includes(`(slug: ${p.slug})`)) problems.push(`llms-full.txt 缺少产品卡：${p.slug}`);
  }
  for (const must of [
    'submit_pricing_application', 'check_application_status', 'SKN005', 'SKN010',
    'indicative unit-price range', 'NOT HELD NOW', '<0.5%', 'Authorization: Bearer', 'Retry-After',
  ]) {
    if (!full.includes(must)) problems.push(`llms-full.txt 缺少关键契约内容：${must}`);
  }
}

if (problems.length) {
  console.error(`[llms-format] ✗ ${problems.length} 个问题：`);
  for (const p of problems) console.error(`  · ${p}`);
  process.exit(1);
}
console.log(`[llms-format] ✓ llms.txt 格式/去重/入口/公开编码检查通过；dist/llms-full.txt 体量与实时 MCP 契约卫生检查通过`);
