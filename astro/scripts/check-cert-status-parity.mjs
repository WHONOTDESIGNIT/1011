#!/usr/bin/env node
/**
 * 认证现状守卫：ISO 13485 / MDSAP 的「当前不持有」口径，23 语种 + 模板 + 档案三处必须一致。
 *
 * 背景（2026-12-31）：站点页面把 ISO 13485 / MDSAP 写成「我们持有」，而同站的
 * public/llms.txt 与 src/data/agent-contract.json 写的是「2026-04-03 失效，当前不持有」，
 * 同一个站点两套口径。build 链上没有任何一条守卫比对这两处，所以矛盾能一直活着。
 *
 * 这条守卫做四件事，全部 fail-closed：
 *   1. 每个语种的状态句必须含该语种自己的「当前不持有」标记短语
 *      （短语登记在 scripts/cert-status-markers.json，取自该语种 teamPage.footer.certInfo）；
 *   2. 模板层：ISO 13485 / MDSAP 的徽章标签必须用 notHeld 标签，不能用 Certified / Compliant；
 *      页脚不得再把两个标准名并排渲染（那行曾经暗示我们持有）；
 *   3. public/supplier.json 的 compliance.iso13485.status / mdsap.status 必须写明「当前不持有」，
 *      不得出现 "current certification"；
 *   4. public/llms.txt 必须同样写明「当前不持有」。
 *
 * 它不判断任何一项认证的现状，也不写死任何一句话该怎么写：现状由业主裁定与
 * docs/claims-evidence.md 的证据台账控制，措辞由 messages/en.json 与标记短语表控制。
 *
 * 用法：node scripts/check-cert-status-parity.mjs（只读，秒级）
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MESSAGES = process.env.LOCALE_MESSAGES_DIR || path.join(ROOT, 'messages');
const MARKERS = path.join(__dirname, 'cert-status-markers.json');

// 必须写明「当前不持有」的键：认证现状句 + 两处徽章标签 + 三个组件页的合规条目。
const STATUS_KEYS = [
  'aboutPages.overview.partner.certificationsValue',
  'aboutPages.overview.certStatus.item2',
  'homepage.quality.item3Desc',
  'homepage.quality.item4Desc',
  'homepage.quality.badgeNotHeld',
  'teamPage.quality.items.iso13485.desc',
  'teamPage.quality.items.mdsap.desc',
  'teamPage.quality.badges.notHeld',
  'componentsCooling.compliance.items.iso13485',
  'componentsFilter.compliance.items.iso13485',
  'componentsLamp.compliance.items.iso13485',
];

const get = (obj, dotted) =>
  dotted.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), obj);
const norm = (s) => String(s).toLowerCase().replace(/\s+/g, ' ').trim();

const problems = [];

if (!existsSync(MARKERS)) {
  console.error('❌ 缺少 ' + MARKERS);
  process.exit(2);
}
const markers = JSON.parse(readFileSync(MARKERS, 'utf8'));

// ── 1. 每个语种的状态句 ──────────────────────────────────────────
const files = readdirSync(MESSAGES).filter((f) => f.endsWith('.json')).sort();
for (const file of files) {
  const locale = file.replace(/\.json$/, '');
  const msg = JSON.parse(readFileSync(path.join(MESSAGES, file), 'utf8'));
  const marker = markers[locale];
  if (typeof marker !== 'string' || !marker.trim()) {
    problems.push(locale + ': cert-status-markers.json 里没有该语种的「当前不持有」标记短语');
    continue;
  }
  const needle = norm(marker);
  for (const key of STATUS_KEYS) {
    const value = get(msg, key);
    if (typeof value !== 'string' || !value.trim()) {
      problems.push(locale + ': ' + key + ' 缺失或不是字符串');
      continue;
    }
    if (!norm(value).includes(needle)) {
      problems.push(locale + ': ' + key + ' 没有写明「当前不持有」（缺标记短语「' + marker + '」）');
    }
  }
}

// ── 2. 模板层 ────────────────────────────────────────────────────
const templateDirs = [path.join(ROOT, 'src', 'pages'), path.join(ROOT, 'src', 'components')];
const walk = (dir, out = []) => {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.astro')) out.push(full);
  }
  return out;
};
for (const file of templateDirs.flatMap((d) => walk(d))) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const text = readFileSync(file, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    if ((line.includes('homepage.quality.badgeIso') || line.includes('homepage.quality.badgeMdsap')) &&
        !line.includes('homepage.quality.badgeNotHeld')) {
      problems.push(rel + ': ISO 13485 / MDSAP 徽章的标签不是「当前不持有」标签');
    }
    if ((line.includes('teamPage.quality.badges.iso13485') || line.includes('teamPage.quality.badges.mdsap')) &&
        !line.includes('teamPage.quality.badges.notHeld')) {
      problems.push(rel + ': ISO 13485 / MDSAP 徽章的标签不是「当前不持有」标签');
    }
    if (line.includes('home.qualitySection.items.2.title') &&
        line.includes('home.qualitySection.items.3.title')) {
      problems.push(rel + ': 仍把 ISO 13485 与 MDSAP 并排渲染（页脚那行曾经暗示我们持有这两个认证）');
    }
  }
}

// ── 3. supplier.json ─────────────────────────────────────────────
const supplierPath = path.join(ROOT, 'public', 'supplier.json');
if (!existsSync(supplierPath)) {
  problems.push('public/supplier.json 不存在');
} else {
  const rawSupplier = readFileSync(supplierPath, 'utf8');
  const supplier = JSON.parse(rawSupplier);
  for (const key of ['iso13485', 'mdsap']) {
    const status = (supplier.compliance && supplier.compliance[key] && supplier.compliance[key].status) || '';
    if (!/not\s+currently\s+held/i.test(status)) {
      problems.push('supplier.json compliance.' + key + '.status 必须写明「当前不持有」，现为「' + status + '」');
    }
    if (/current\s+certification/i.test(rawSupplier)) {
      problems.push('supplier.json 里仍出现 "current certification"');
    }
  }
}

// ── 4. llms.txt ──────────────────────────────────────────────────
const llmsPath = path.join(ROOT, 'public', 'llms.txt');
if (!existsSync(llmsPath)) {
  problems.push('public/llms.txt 不存在');
} else if (!/not\s+currently\s+held/i.test(readFileSync(llmsPath, 'utf8'))) {
  problems.push('llms.txt 没有写明 ISO 13485 / MDSAP「当前不持有」');
}

if (problems.length) {
  console.error('❌ 认证现状守卫未通过（' + problems.length + ' 处）');
  for (const p of problems.slice(0, 40)) console.error('   · ' + p);
  if (problems.length > 40) console.error('   … 其余 ' + (problems.length - 40) + ' 处');
  process.exit(1);
}

console.log('✅ 认证现状守卫通过：' + files.length + ' 个语种的状态句、模板徽章与页脚、' +
  'supplier.json 与 llms.txt 的 ISO 13485 / MDSAP 口径一致（均为「当前不持有」）');