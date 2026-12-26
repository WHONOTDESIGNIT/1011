// 构建产物监控基线：页面数 / 产物体积 / SEO 完整性 / _redirects 结构
//
// 首跑（scripts/baseline.json 不存在时）：测量当前 dist 并写入基线快照，exit 0。
// 后续构建：与基线对比，超出容差输出警告（warn，exit 0）或失败（fail，exit 1）。
//
// 指标与容差（2026-08-31 与用户确认）：
//   htmlTotal       HTML 总数 ±30            —— 允许少量新增/删除文章
//   htmlPerLocale   每语言博客页 ±2          —— 允许单语言小幅调整
//
// ⚠️ 计数规则（2026-09-14 踩坑记录，改基线前必须按这条核对）：
//   astro.config 用 i18n fallbackType:'rewrite'，缺失语种会生成 fallback 页，因此
//     · 新增一篇【英文】文章        = +22 个 HTML（1 篇英文 + 21 个 fallback 重写页）
//     · 把已存在的 fallback 补成真实译文 = 页数【完全不变】（只替换内容，sitemap 才 +1/语种）
//   d7ce992 误按「21 篇译文 = +21 页」把 htmlTotal 从 3037 提到 3058，实际仍是 3037，
//   差值 21 超过 ±10 容差，于是此后每次部署都在这一步中断（线上冻结 2.5 小时）。
//   sitemap 条数与 HTML 总数不是一回事：sitemap 只收录 self-canonical 的本地化 URL。
//   astroAssetSize  _astro 总量 +15% warn / +30% fail
//   maxCssChunk     最大 CSS chunk +10% warn / +20% fail
//   maxJsChunk      最大 JS chunk  +10% warn / +20% fail
//   sitemapUppercase /pt-BR /pt-PT 大写 URL 必须为 0（严格）
//   redirectsIntact pt 通配/旧大写 301/404 兜底规则完整（严格）
//   hreflangComplete 每语言首页含 21 语言 + x-default hreflang，且无大写 pt href（严格）
//
// baseline.json 提交进仓库，保证 CI 每次与同一份基线对比，不随本地重跑漂移。
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { countBlogPagesPerLocale } from './lib/url-count.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '../dist');
const BASELINE_PATH = path.join(__dirname, 'baseline.json');

// 构建启用的 22 个 locale（Astro currentLocale 内部 code；目录名 = code.toLowerCase()）
const BUILD_LOCALES = ['en', 'tr', 'ro', 'ar', 'es', 'fr', 'ru', 'he', 'fa', 'el', 'pt-BR', 'pt-PT', 'nl', 'id', 'th', 'pl', 'ja', 'ko', 'cs', 'vi', 'de', 'it', 'hi'];

// hreflang 契约 = SeoHead.astro 实际输出的 22 语言 + x-default
// （2026-09-02 补齐 ro：此前 SeoHead 默认组 21 语言历史遗留缺 ro，随按语言拆分 sitemap 一并修复）
const HREFLANG_CONTRACT = ['en', 'tr', 'ro', 'ar', 'es-ES', 'fr', 'ru', 'he', 'fa', 'el', 'pt-BR', 'pt-PT', 'nl', 'pl', 'ja', 'ko', 'id', 'th', 'cs', 'vi', 'de', 'it', 'hi'];

const TOL = {
  htmlTotalDelta: 30,
  htmlPerLocaleDelta: 2,
  assetWarnPct: 0.15,
  assetFailPct: 0.30,
  chunkWarnPct: 0.10,
  chunkFailPct: 0.20,
};

// ── 测量 ────────────────────────────────────────────────
function walkFiles(dir, ext) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, ext));
    else if (!ext || entry.name.endsWith(ext)) out.push({ name: entry.name, size: statSync(full).size });
  }
  return out;
}

// 计数口径与本地测量工具共用同一份实现（scripts/lib/url-count.mjs），不各写一遍。
function countBlogPerLocale() {
  return countBlogPagesPerLocale(DIST, BUILD_LOCALES);
}

function measure() {
  const htmlFiles = walkFiles(DIST, '.html');
  const astroFiles = walkFiles(path.join(DIST, '_astro'));
  const css = astroFiles.filter((f) => f.name.endsWith('.css'));
  const js = astroFiles.filter((f) => f.name.endsWith('.js'));

  // sitemap：按语言拆分（generate-sitemap.mjs 产物）
  //   1 个索引（sitemap.xml）+ 22 个语言子文件（sitemap-<urlPath>.xml）
  //   sitemapUppercase — 全部 sitemap 文件中大写 pt URL 必须为 0（严格）
  const sitemapFiles = existsSync(DIST)
    ? readdirSync(DIST).filter((f) => f.startsWith('sitemap') && f.endsWith('.xml')).sort()
    : [];
  const sitemapContent = sitemapFiles.map((f) => readFileSync(path.join(DIST, f), 'utf8')).join('\n');
  const sitemapUppercase = sitemapContent ? (sitemapContent.match(/\/pt-BR|\/pt-PT/g) || []).length : -1; // -1 = 缺失
  // 索引 loc 数应等于语言数（22：en + 21）
  const sitemapIndexLocs = existsSync(path.join(DIST, 'sitemap.xml'))
    ? (readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').match(/<loc>/g) || []).length
    : 0;

  // _redirects：pt 规则 + 404 兜底
  const redirectsPath = path.join(DIST, '_redirects');
  const redirectsRequired = [
    '/pt-br/:splat /pt-br/:splat.html 200',
    '/pt-pt/:splat /pt-pt/:splat.html 200',
    '/pt-BR/:splat /pt-br/:splat 301!',
    '/pt-PT/:splat /pt-pt/:splat 301!',
  ];
  let redirects = { ok: false, reason: '_redirects 缺失' };
  if (existsSync(redirectsPath)) {
    const lines = readFileSync(redirectsPath, 'utf8')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('#'));
    const missing = redirectsRequired.filter((r) => !lines.includes(r));
    const catchAllOk = lines[lines.length - 1] === '/* /404.html 404';
    const reason = [
      missing.length ? `缺失规则: ${missing.join(', ')}` : '',
      catchAllOk ? '' : `404 兜底缺失或不在末尾（末行: ${lines[lines.length - 1] ?? '(空)'}）`,
    ].filter(Boolean).join('; ');
    redirects = { ok: missing.length === 0 && catchAllOk, reason: reason || 'ok' };
  }

  // hreflang：每语言首页含 21 语言 + x-default，且 href 无大写 pt
  let hreflang = { ok: true, issues: [], checked: 0 };
  for (const loc of BUILD_LOCALES) {
    const home = loc === 'en' ? path.join(DIST, 'index.html') : path.join(DIST, `${loc.toLowerCase()}.html`);
    if (!existsSync(home)) {
      hreflang.issues.push(`${loc}: 首页缺失 ${path.basename(home)}`);
      continue;
    }
    const html = readFileSync(home, 'utf8');
    hreflang.checked++;
    const hrefs = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)"[^>]*href="([^"]+)"/g)].map((m) => ({ lang: m[1], href: m[2] }));
    const langs = new Set(hrefs.map((h) => h.lang));
    const missing = HREFLANG_CONTRACT.filter((l) => !langs.has(l));
    if (!langs.has('x-default')) missing.push('x-default');
    if (missing.length) hreflang.issues.push(`${loc}: 缺少 hreflang ${missing.join(', ')}`);
    const upper = hrefs.find((h) => /\/pt-BR\/|\/pt-PT\//.test(h.href));
    if (upper) hreflang.issues.push(`${loc}: 存在大写 pt href ${upper.href}`);
  }
  hreflang.ok = hreflang.issues.length === 0;

  // 全站级 SEO 健全性（2026-09-22 新增，对应 Ahrefs Site Audit 的两个 Error 级问题）：
  //  a) 每页必须恰好 1 个 <title> 与 1 个 meta description —— 曾有 6 个「自建 head」的页面
  //     同时手写这两者又调用 SeoHead，等于 132 个页面重复输出（Ahrefs 报 Multiple title/description tags）。
  //  b) hreflang 互指闭环 —— 每个 alternate 的目标必须真实存在（是某页的 canonical）且回指本页，
  //     否则即 Ahrefs 的 "Missing reciprocal hreflang (no return-tag)"。
  //     注意 x-default 指向英文页是设计如此，不参与互指判定。
  const seo = { ok: true, issues: [], pages: 0, dupTitle: [], dupDesc: [], noReciprocal: [], unknownTarget: [] };
  if (existsSync(DIST)) {
    // 注意：上面的 walkFiles 只返回 {name,size}，这里需要相对路径，故单独递归一遍
    const allHtml = [];
    (function rec(dir) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) rec(full);
        else if (entry.name.endsWith('.html')) allHtml.push(full);
      }
    })(DIST);
    seo.pages = allHtml.length;
    const canonOf = new Map();
    const altsOf = new Map();
    for (const p of allHtml) {
      let html;
      try { html = readFileSync(p, 'utf8'); } catch { continue; }
      const rel = path.relative(DIST, p).replace(/\\/g, '/');
      if ((html.match(/<title[\s>]/g) ?? []).length > 1) seo.dupTitle.push(rel);
      const descCount = (html.match(/<meta\s+name="description"/g) ?? []).length + (html.match(/<meta\s+content="[^"]*"\s+name="description"/g) ?? []).length;
      if (descCount > 1) seo.dupDesc.push(rel);
      const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      if (!canon) continue;
      const key = canon.replace(/\/$/, '');
      canonOf.set(key, rel);
      altsOf.set(key, [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)"[^>]*href="([^"]+)"/g)].map((m) => ({ lang: m[1], href: m[2].replace(/\/$/, '') })));
    }
    for (const [url, alts] of altsOf) {
      for (const a of alts) {
        if (a.lang === 'x-default') continue; // 设计上指向英文页
        if (!canonOf.has(a.href)) { seo.unknownTarget.push(`${url} → ${a.href}`); continue; }
        if (!(altsOf.get(a.href) ?? []).some((b) => b.href === url)) seo.noReciprocal.push(`${url} --${a.lang}--> ${a.href}`);
      }
    }
    if (seo.dupTitle.length) seo.issues.push(`${seo.dupTitle.length} 个页面有多个 <title>（例：${seo.dupTitle.slice(0, 3).join(', ')}）`);
    if (seo.dupDesc.length) seo.issues.push(`${seo.dupDesc.length} 个页面有多个 meta description（例：${seo.dupDesc.slice(0, 3).join(', ')}）`);
    if (seo.noReciprocal.length) seo.issues.push(`${seo.noReciprocal.length} 条 hreflang 缺回指（例：${seo.noReciprocal.slice(0, 3).join(' | ')}）`);
    if (seo.unknownTarget.length) seo.issues.push(`${seo.unknownTarget.length} 条 hreflang 指向不存在的 URL（例：${seo.unknownTarget.slice(0, 3).join(' | ')}）`);
    seo.ok = seo.issues.length === 0;
  }

  return {
    htmlTotal: htmlFiles.length,
    htmlPerLocale: countBlogPerLocale(),
    astroAssetSize: astroFiles.reduce((s, f) => s + f.size, 0),
    maxCssChunk: css.length ? Math.max(...css.map((f) => f.size)) : 0,
    maxJsChunk: js.length ? Math.max(...js.map((f) => f.size)) : 0,
    sitemapUppercase,
    sitemapFileCount: sitemapFiles.length,
    sitemapIndexLocs,
    redirectsIntact: redirects.ok,
    redirectsReason: redirects.reason,
    hreflangComplete: hreflang.ok,
    hreflangIssues: hreflang.issues,
    hreflangChecked: hreflang.checked,
    seoPagesChecked: seo.pages,
    seoIssues: seo.issues,
  };
}

// ── 输出与判定 ────────────────────────────────────────────
const results = [];
const ok = (msg) => results.push({ level: 'ok', msg });
const warn = (msg) => results.push({ level: 'warn', msg });
const fail = (msg) => results.push({ level: 'fail', msg });
const fmtKB = (b) => `${(b / 1024).toFixed(1)} KB`;

function compare() {
  const cur = measure();
  const base = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));

  // 页面总数
  const htmlDelta = Math.abs(cur.htmlTotal - base.htmlTotal);
  if (htmlDelta > TOL.htmlTotalDelta) {
    fail(`htmlTotal: 基线 ${base.htmlTotal}±${TOL.htmlTotalDelta}，当前 ${cur.htmlTotal}`);
    console.error('\n提示：先确认这次改动是否真的增减了 HTML 页数——');
    console.error('  · 新增【英文】文章 = +22 页（1 + 21 个 i18n fallback 重写页）');
    console.error('  · 已有 fallback 补成真实译文 = 页数不变（只换内容，sitemap 才 +1）');
    console.error('  · 要么修正基线里的 htmlTotal/htmlPerLocale，要么说明为什么页面数真的变了。\n');
  } else ok(`htmlTotal: ${cur.htmlTotal}（基线 ${base.htmlTotal}，±${TOL.htmlTotalDelta}）`);

  // 每语言博客页（字段是"博客页"，不是"全部页面"：静态页与分类页不计入）
  // 键名从 htmlPerLocale 改为 blogPerLocale：旧名读起来像全页口径，实际只数 dist/<locale>/blog。
  // 兼容旧基线：两个键都读。
  const perLocaleBase = base.blogPerLocale ?? base.htmlPerLocale;
  const perLocaleFails = [];
  for (const loc of BUILD_LOCALES) {
    const b = perLocaleBase?.[loc];
    if (b === undefined) { perLocaleFails.push(`基线缺语言 ${loc}`); continue; }
    const c = cur.htmlPerLocale[loc] ?? 0;
    if (Math.abs(c - b) > TOL.htmlPerLocaleDelta) perLocaleFails.push(`expected ${b}, got ${c} for ${loc}`);
  }
  if (perLocaleFails.length) fail(`blogPerLocale: ${perLocaleFails.join('; ')}`);
  else ok(`blogPerLocale: ${BUILD_LOCALES.length} 语言的博客页全部在 ±${TOL.htmlPerLocaleDelta} 内（静态页/分类页不计入）`);

  // 清单与页数的对平：htmlTotal 应当正好等于 site-urls.txt 条数 + 已知不可索引页。
  // 这条把"23 个页面不在清单里"从口头常识变成每次构建都在验的断言：
  // 差值变大 = 多出了不参与索引的空壳页（例如只写英文、其余语种出 fallback shim）。
  const URL_FILE = path.resolve(__dirname, '../../site-urls.txt');
  const BREAKDOWN_FILE = path.resolve(__dirname, '../../site-urls.breakdown.json');
  let urlCount = null;
  let breakdown = null;
  try {
    urlCount = readFileSync(URL_FILE, 'utf8').split('\n').filter((l) => l.trim()).length;
    breakdown = JSON.parse(readFileSync(BREAKDOWN_FILE, 'utf8'));
  } catch {
    warn(`urlList: 找不到站点清单或其分解文件，跳过对平检查（generate-site-urls 正常会先生成）`);
  }
  if (urlCount !== null) {
    // 分解式只从 generate-site-urls 写出的文件里取，不在任何文档里手写。
    // generate-site-urls 已把"每语种篇数"改名为 blogPostsPerLocale（各语种可不等），
    // 旧字段 blogPerLocale 不再存在，直接读会打印 undefined。
    const perLocale = breakdown?.blogPostsPerLocale;
    const uniformPosts = perLocale && new Set(Object.values(perLocale)).size <= 1;
    const breakdownText = breakdown
      ? `静态 ${breakdown.staticPaths}×${breakdown.locales} + 博客 ${
          uniformPosts
            ? `${Object.values(perLocale)[0]}×${breakdown.locales}`
            : `${breakdown.blogPosts}（各语种不等）`
        } + 分类 ${breakdown.categoryPerLocale}×${breakdown.locales}`
      : '（缺分解文件）';
    if (typeof base.nonIndexablePages !== 'number') {
      fail('urlList: baseline.json 缺 nonIndexablePages，无法对平页面数与清单条数');
    } else {
      const delta = cur.htmlTotal - urlCount;
      if (delta !== base.nonIndexablePages) {
        fail(`urlList: 页面 ${cur.htmlTotal} - 清单 ${urlCount} = ${delta}，基线已知不可索引 ${base.nonIndexablePages}`);
        console.error('\n提示：这个差值只应包含"不进清单、也不进 sitemap"的页面——');
        console.error('  · 当前基线内的集合：22 个 404（根 + 21 语种）+ 1 个 /__forms 占位页');
        console.error('  · 差值变大通常意味着新增了只写英文的文章：每篇会多出 21 个 fallback shim');
        console.error('  · 空壳页不是"上线内容"，要么补译文消掉，要么在 baseline.json 里写明为什么留着。');
        console.error('\n如果你刚合并的是【译文】，这个红色是预期的，不是错误：');
        console.error('  每译完一篇，21 个 shim 从空壳页变成真实页面 → htmlTotal 不变，');
        console.error('  site-urls.txt 反而 +21，于是这个差值和 sitemapCanonicalMismatch 双双下降。');
        console.error('  在 astro/ 下跑 `npm run baseline:measure`，把它打印的实测值抄进 baseline.json，再构建一次即为绿。\n');
      } else {
        ok(`urlList: 清单 ${urlCount} 条（${breakdownText}）+ 已知不可索引 ${delta} = 页面 ${cur.htmlTotal}`);
      }
    }
  }

  // 产物体积
  for (const [name, curVal, baseVal, warnPct, failPct] of [
    ['astroAssetSize', cur.astroAssetSize, base.astroAssetSize, TOL.assetWarnPct, TOL.assetFailPct],
    ['maxCssChunk', cur.maxCssChunk, base.maxCssChunk, TOL.chunkWarnPct, TOL.chunkFailPct],
    ['maxJsChunk', cur.maxJsChunk, base.maxJsChunk, TOL.chunkWarnPct, TOL.chunkFailPct],
  ]) {
    if (curVal <= baseVal) { ok(`${name}: ${fmtKB(curVal)}（基线 ${fmtKB(baseVal)}）`); continue; }
    const pct = (curVal - baseVal) / baseVal;
    if (pct > failPct) fail(`${name}: 增长 +${(pct * 100).toFixed(1)}%（基线 ${fmtKB(baseVal)} → ${fmtKB(curVal)}，>+${(failPct * 100).toFixed(0)}% fail）`);
    else if (pct > warnPct) warn(`${name}: 增长 +${(pct * 100).toFixed(1)}%（>+${(warnPct * 100).toFixed(0)}% warn / +${(failPct * 100).toFixed(0)}% fail）`);
    else ok(`${name}: ${fmtKB(curVal)}（+${(pct * 100).toFixed(1)}%）`);
  }

  // 严格项
  if (cur.sitemapUppercase === -1) fail('sitemap.xml 缺失');
  else if (cur.sitemapFileCount !== BUILD_LOCALES.length + 1) fail(`sitemap: 期望 1 索引 + ${BUILD_LOCALES.length} 语言子文件，实际 ${cur.sitemapFileCount} 个`);
  else if (cur.sitemapIndexLocs !== BUILD_LOCALES.length) fail(`sitemap: 索引应含 ${BUILD_LOCALES.length} 个语言 loc，实际 ${cur.sitemapIndexLocs} 个`);
  else if (cur.sitemapUppercase === 0) ok(`sitemap: 1 索引 + ${BUILD_LOCALES.length} 语言子文件，无大写 /pt-BR /pt-PT URL`);
  else fail(`sitemap: 检测到 ${cur.sitemapUppercase} 处大写 pt URL`);

  if (cur.redirectsIntact) ok('_redirects: pt 通配 / 旧大写 301 / 404 兜底完整');
  else fail(`_redirects: ${cur.redirectsReason}`);

  if (cur.hreflangComplete) ok(`hreflang: ${cur.hreflangChecked} 页首页 × ${HREFLANG_CONTRACT.length}+x-default 齐全，无大写 pt href`);
  else fail(`hreflang: ${cur.hreflangIssues.join('；')}`);

  // 全站级 SEO 健全性（对应 Ahrefs Site Audit 的 Error 级问题，严格失败）
  if (Array.isArray(cur.seoIssues) && cur.seoIssues.length === 0) {
    ok(`SEO 健全性: ${cur.seoPagesChecked} 个页面均只有 1 个 <title> 与 1 个 meta description，hreflang 全部互指闭环`);
  } else if (Array.isArray(cur.seoIssues)) {
    fail(`SEO 健全性: ${cur.seoIssues.join('；')}`);
  } else {
    fail('SEO 健全性: 未产出检查结果（seoIssues 缺失）');
  }
}

// ── 主流程 ────────────────────────────────────────────────
if (!existsSync(DIST)) {
  console.error(`❌ dist 不存在（${DIST}），请先执行 npm run build`);
  process.exit(1);
}

if (!existsSync(BASELINE_PATH)) {
  const snapshot = measure();
  snapshot.createdAt = new Date().toISOString();
  writeFileSync(BASELINE_PATH, JSON.stringify(snapshot, null, 2));
  console.log('✅ baseline.json written（首跑快照，已提交进仓库）');
  console.log(`   页面 ${snapshot.htmlTotal}，_astro ${fmtKB(snapshot.astroAssetSize)}，hreflang 校验 ${snapshot.hreflangChecked} 页`);
  process.exit(0);
}

compare();

const hasFail = results.some((r) => r.level === 'fail');
const hasWarn = results.some((r) => r.level === 'warn');
console.log('\n—— 构建基线校验 ——');
for (const r of results) {
  const icon = r.level === 'fail' ? '❌' : r.level === 'warn' ? '⚠️' : '✅';
  console.log(`${icon} ${r.msg}`);
}
console.log(hasFail ? '\n❌ 基线校验失败（构建中断）' : hasWarn ? '\n⚠️ 基线校验通过（有警告，请人工确认）' : '\n✅ all checks passed');
process.exit(hasFail ? 1 : 0);
