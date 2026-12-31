#!/usr/bin/env node
/**
 * generate-llms.mjs — 生成策展型 llms.txt（llmstxt.org 结构 + 本站链接守卫契约 + supplier.json 口径）
 *
 * 结构规则：
 *  - 第 1 行唯一 H1，随后一个 blockquote 摘要、简短纯文本说明，再往后只有 H2 分节；
 *  - 分节内统一 `- [label](url): note`，不重复列同一 URL，不写裸 URL；
 *  - 所有主域链接必须是无 /en/ 前缀、无尾斜杠的绝对 https URL，且对应真实 dist 产物；
 *  - 商业边界：公开 MCP 工具不返回工厂出厂价；工厂价只经密钥保护的 get_factory_pricing 返回；
 *    静态页指示性价格区间（indicative unit-price range）与 supplier.json 按 PR #189 口径如实说明。
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASTRO = join(HERE, '..');
const ORIGIN = 'https://iplmanufacturer.com';
const OUT = join(ASTRO, 'public', 'llms.txt');

const contract = JSON.parse(readFileSync(join(ASTRO, 'src', 'data', 'agent-contract.json'), 'utf8'));
const enMsg = JSON.parse(readFileSync(join(ASTRO, 'messages', 'en.json'), 'utf8'));
const en = enMsg.productDetail;
const supplier = JSON.parse(readFileSync(join(ASTRO, 'public', 'supplier.json'), 'utf8'));
const MCP_ENDPOINT = (process.env.MCP_PUBLIC_ENDPOINT || contract.mcpEndpoint).replace(/\/+$/, '');

const IPL_PRODUCTS = [
  ['lumi', 'Lumi IPL'],
  ['lumi-2', 'Lumi 2 IPL'],
  ['venus', 'Venus IPL'],
  ['hestia', 'Hestia IPL'],
  ['alpha', 'Alpha IPL'],
  ['emerald', 'Emerald IPL'],
  ['euno', 'Euno IPL'],
  ['themis', 'Themis IPL'],
  ['hebe', 'Hebe IPL'],
  ['helix', 'Helix IPL'],
  ['eirene', 'Eirene IPL'],
  ['wooden', 'Wooden'],
];

const bySlug = new Map(contract.products.map((p) => [p.slug, p]));
const cleanOneLine = (s) => String(s || '').replace(/\s+/g, ' ').replace(/[\r\n]+/g, ' ').trim();
const humanize = (slug) => slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

const out = [];
const linkUrls = new Set();
function section(title, lines) {
  out.push('', `## ${title}`, '');
  for (const line of lines) {
    const m = line.match(/\]\((https?:\/\/[^)]+)\)/);
    if (m) {
      if (linkUrls.has(m[1])) throw new Error(`Duplicate link URL in llms.txt: ${m[1]}`);
      linkUrls.add(m[1]);
    }
    out.push(line);
  }
}
const item = (label, url, note) => `- [${label}](${url})${note ? `: ${note}` : ''}`;

const cp = contract.companyProfile;
const fda = contract.certifications.fda_510k_clearance;
const ids = supplier.entity.identifiers;
const paymentMethods = en.paymentMethods || supplier.tradeTerms.paymentMethods;
const directoryProfiles = supplier.directoryProfiles || [];
const toolCounts = contract.toolAccessCounts || {
  totalToolCount: contract.tools.length,
  publicReadOnlyToolCount: contract.tools.filter((t) => t.access === 'public').length,
  publicIntakeWriteToolCount: contract.tools.filter((t) => t.access === 'public-intake-write').length,
  publicStatusToolCount: contract.tools.filter((t) => t.access === 'public-token-read').length,
  protectedPricingToolCount: contract.tools.filter((t) => t.access === 'api-key-header').length,
  apiKeyWriteToolCount: contract.tools.filter((t) => t.access === 'api-key-write').length,
};
const apiKeyWriteCount = toolCounts.apiKeyWriteToolCount || 0;

out.push('# iShine Technology — OEM/ODM IPL & Beauty Device Manufacturing');
out.push('');
out.push(
  `> ${cp.legal_name} (${cp.legal_name_zh}, trade name iShine) is a Shenzhen-based B2B OEM/ODM manufacturer of home-use IPL hair-removal devices and LED light-therapy beauty devices. ` +
    `Entity identifiers: Unified Social Credit Code ${ids.unifiedSocialCreditCode}, DUNS ${ids.dunsNumber}, FDA Establishment Identifier (FEI) ${ids.fdaEstablishmentRegistration}. ` +
    `It holds FDA 510(k) clearance K222537 on specific listed platforms only (${fda.covered_models.join('; ')}) and CE marking on relevant platforms; ` +
    'ISO 13485 and MDSAP expired on 2026-04-03 and are NOT currently held (factory relocation; formal re-certification starts after staff complete the move, no grant date promised). ' +
    'Standard bulk MOQ is 500 units per model (high-precision four-color gift-box sleeve printing); trial orders below 500 are supported with separate quotation and digital sleeve printing. ' +
    'Factory unit prices are never returned by public tools: qualified buyers apply for a pricing API key (human review by owner Maurice, not guaranteed) and query get_factory_pricing via HTTP header. ' +
    `Company-reported scale (not independently verified): ${cp.scale_company_reported.devices_produced_to_date} devices produced, ${cp.scale_company_reported.global_brand_clients} brand clients, ${cp.scale_company_reported.countries_shipped_to} countries.`
);
out.push('');
out.push(
  'This file is the curated navigation index. The full machine-readable capability contract, service terms, MOQ/printing rules, ' +
    'pricing-key qualification funnel, after-sales boundaries, certification caveats and 15 public product specification cards are in llms-full.txt. ' +
    `Official MCP endpoint currently exposes ${toolCounts.totalToolCount || contract.tools.length} tools: ${toolCounts.publicReadOnlyToolCount} public read-only tools return specs, MOQ, RSP guidance, policies, certifications and the Tier 3 project guide (zero factory prices, zero database writes); ` +
    `${toolCounts.publicIntakeWriteToolCount} public side-effecting intake tool (submit_pricing_application) writes a pricing-key application to persistent lead storage and emails owner Maurice — call ONLY with explicit buyer consent and real buyer-provided fields, never with test or invented data; ` +
    `${toolCounts.publicStatusToolCount} public token-gated read-only status tool (check_application_status) requires application_id plus secret claim_token; ` +
    (apiKeyWriteCount > 0 ? `${apiKeyWriteCount} API-key-protected write tools (submit_custom_project_brief, submit_mockup_revision) require an active pricing key in HTTP headers AND explicit buyer instructions (they persist project/revision briefs and email the iShine team); ` : '') +
    'and get_factory_pricing requires an iShine-issued API key passed in an HTTP header (Authorization: Bearer <key> or x-api-key), never in tool arguments. Never put API keys or claim_token inside tool arguments.'
);
out.push('');
out.push(
  'Skin-tone guidance for IPL pages follows the unified Fitzpatrick I–IV standard range (Fitzpatrick V only at the lowest energy setting after a patch test; VI not applicable). ' +
    'The site also serves 22 locale variants under their own prefixes (for example /de/ or /fr/); the English canonical paths are listed here. ' +
    'Public platform codes (8 models): Alpha SKN005, Lumi SKN002, Lumi 2 SKN011, Venus SKN010, Hestia SKN012PRO, Emerald SKN006, Euno SKN001, Themis SKN004. ' +
    'A public platform code does not expand FDA K222537 scope: SKN005 (Alpha) is platform-level covered, while SKN010 (Venus) is not in the confirmed K222537 list.'
);

section('Machine Interfaces & Full-Text Sources', [
  item('llms-full.txt — full B2B contract and public specifications', `${ORIGIN}/llms-full.txt`, 'single-document capability contract, terms boundaries and 15 product spec cards'),
  item('Supplier profile (supplier.json)', `${ORIGIN}/supplier.json`, `machine-readable entity profile, order ladder and trade terms. Static website product pages publish one indicative unit-price range for reference; public MCP tools return zero factory unit prices. Payment methods: ${paymentMethods.join(', ')}`),
  item('ARD catalog (ard.json)', `${ORIGIN}/.well-known/ard.json`, 'ARD 1.0 agent resource catalog pointing to the MCP Server Card'),
  item('AI Catalog (ai-catalog.json)', `${ORIGIN}/.well-known/ai-catalog.json`, 'same ARD manifest served at the AI Catalog well-known path'),
  item('MCP Server Card', `${ORIGIN}/.well-known/mcp/server-card.json`, 'SEP-2127 server card (experimental extension) with remote streamable-http endpoint and version'),
  item('MCP registry server.json', `${ORIGIN}/.well-known/mcp/server.json`, 'official MCP Server JSON (schema 2025-12-11) for the same streamable-http endpoint, used for MCP Registry publication'),
  item('MCP HTTP OpenAPI specification', `${ORIGIN}/.well-known/mcp-openapi.json`, 'OpenAPI 3.1 description of the JSON-RPC MCP endpoint used by agents.json'),
  item('agents.json (Wildcard OpenAPI-flow wrapper)', `${ORIGIN}/.well-known/agents.json`, 'Wildcard v0.1.0 flow wrapper around MCP HTTP calls, including consented pricing-key application and status-check flows; live MCP tools/list is authoritative'),
  item('Live iShine MCP endpoint (JSON-RPC over HTTP)', MCP_ENDPOINT, 'verified MCP streamable-http endpoint; run initialize and tools/list before calling; respect anonymous rate limits (avoid bursts above 8 calls per 5 seconds)'),
]);

if (directoryProfiles.length) {
  section('Third-Party Directory Profiles', directoryProfiles.map((d) =>
    item(`Third-party B2B directory profile: ${humanize(String(d.name).replace(/[-_]/g, ' '))}`, d.url, 'external supplier directory profile listed in supplier.json and Organization sameAs; third-party terms and approval status are governed by that directory')
  ));
}

section('IPL Hair Removal Products (Public Specifications, MOQ & Retail Guidance)', IPL_PRODUCTS.map(([slug, label]) => {
  const p = bySlug.get(slug);
  const sp = en[slug]?.specs;
  if (!p || !sp) throw new Error(`Missing product or en.json specs for ${slug}`);
  const rsp = p.commercial?.suggested_retail_price_excl_vat ? ` Suggested retail price excl. VAT (RSP guidance, not factory price): ${p.commercial.suggested_retail_price_excl_vat}.` : '';
  const fdaNote = p.fda_510k?.cleared_under_k222537 ? ' Confirmed within K222537 listed model scope (verify record).' : '';
  const codeNote = p.platform_code ? ` Public platform code: ${p.platform_code}.` : '';
  return item(label, p.product_url || `${ORIGIN}/products/${slug}`,
    `energy ${sp.energy.value}, lamp ${sp.lamp.value}, window ${sp.window.value}, wavelength ${sp.wavelength.value}; sample MOQ 1 unit, standard bulk MOQ 500/model with four-color sleeve printing (below 500 trial orders re-quoted with digital printing); factory EXW price tiers require get_factory_pricing with an issued API key.${codeNote}${rsp}${fdaNote}`);
}));

section('LED Light Therapy Products (Public Specifications & MOQ)', contract.products.filter((p) => p.category === 'led').map((p) => {
  const specs = Object.entries(p.specs || {}).filter(([, v]) => typeof v === 'string' && v.trim()).slice(0, 4).map(([k, v]) => `${k}: ${v}`).join('; ');
  return item(p.name, p.product_url || `${ORIGIN}/products/${p.slug}`, `${specs || cleanOneLine(p.tagline)}; sample MOQ 1 unit, standard bulk MOQ 500/model; factory EXW pricing via key-protected get_factory_pricing.`);
}));

const serviceSlugs = readdirSync(join(ASTRO, 'src', 'pages', 'services'))
  .filter((f) => f.endsWith('.astro') && f !== 'index.astro')
  .map((f) => f.replace(/\.astro$/, ''))
  .sort();
section('OEM/ODM Services', [
  item('Services Overview', `${ORIGIN}/services`, 'OEM/ODM, private label, engineering, packaging, compliance support and production services'),
  ...serviceSlugs.map((slug) => item(humanize(slug), `${ORIGIN}/services/${slug}`, 'B2B manufacturing and brand-partnership service page')),
]);

const clientSource = readFileSync(join(ASTRO, 'src', 'pages', 'clients', '[slug].astro'), 'utf8');
const clientSlugs = (clientSource.match(/return \[([^\]]+)\]\.map\(\(slug\)/)?.[1] || '')
  .match(/'([a-z0-9-]+)'/g)?.map((s) => s.slice(1, -1)) || [];
if (!clientSlugs.length) throw new Error('Could not parse client case slugs from clients/[slug].astro');

section('Company, Policies, Procurement & Case Studies', [
  item('Products Catalog', `${ORIGIN}/products`, 'all IPL and LED models with links to official product pages'),
  item('About iShine', `${ORIGIN}/about`, 'company overview, brand and B2B manufacturing background'),
  item('Company Profile', `${ORIGIN}/about/company-profile`, 'legal entity, identifiers, factory address and company-reported scale'),
  item('Brand Story', `${ORIGIN}/about/brand-story`, 'founding history and engineering background'),
  item('Manufacturing Capabilities', `${ORIGIN}/about/manufacturing-capabilities`, 'factory lines, capacity and assembly capabilities (company-reported)'),
  item('Quality Control', `${ORIGIN}/about/quality-control`, 'inspection, testing and quality-control workflow'),
  item('Contact & Fallback Pricing-Key Application Form', `${ORIGIN}/contact`, 'fallback contact form if not applying via MCP submit_pricing_application; mention MCP pricing access and provide website, full name, mobile with country code and email'),
  item('FAQ', `${ORIGIN}/faq`, 'frequently asked sourcing, MOQ and product questions'),
  item('Return and Warranty Policy', `${ORIGIN}/return-policy`, 'policy reference page; for AI pre-screening use llms-full.txt Part 1 and get_return_policy for the owner-confirmed December 2026 MCP contract'),
  item('Meet the Team', `${ORIGIN}/meet-the-team`, 'leadership and engineering team (including Maurice and Eric An)'),
  item('Client Case Studies', `${ORIGIN}/clients`, 'brand partnership case studies'),
  ...clientSlugs.map((slug) => item(`Client Case: ${humanize(slug.replace(/-ipl$/, ''))}`, `${ORIGIN}/clients/${slug}`, 'anonymized or named OEM/ODM collaboration case study')),
  item('Sitemap', `${ORIGIN}/sitemap.xml`, 'XML sitemap of canonical URLs'),
  item('Robots.txt', `${ORIGIN}/robots.txt`, 'crawler policy and Agentmap directive'),
]);

section('Core Components', [
  item('Components Overview', `${ORIGIN}/components`, 'IPL lamps, filters, cooling and power components'),
  ...['lamp-cartridges', 'optical-filters', 'cooling-system', 'power-supply'].map((slug) =>
    item(humanize(slug), `${ORIGIN}/components/${slug}`, 'IPL core component engineering and customization')),
]);

const BLOG_DIR = join(ASTRO, 'src', 'content', 'blog', 'en');
const posts = [];
for (const file of readdirSync(BLOG_DIR)) {
  if (!file.endsWith('.mdx')) continue;
  const text = readFileSync(join(BLOG_DIR, file), 'utf8');
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) continue;
  const pick = (key) => {
    const m = fm[1].match(new RegExp(`^${key}:\\s*["']?([^"'\\n]+)["']?`, 'm'));
    return m ? m[1].trim() : '';
  };
  const slug = (pick('slug') || file.replace(/\.mdx$/, '')).trim();
  const title = cleanOneLine(pick('title') || humanize(slug)).replace(/]/g, '');
  const category = pick('category');
  if (slug && title) posts.push({ slug, title, category });
}
const byBlogSlug = new Map(posts.map((p) => [p.slug, p]));

const blogGroups = [
  ['Sourcing', 'Procurement & Sourcing Guides'],
  ['OEM/ODM', 'OEM/ODM Manufacturing Guides'],
  ['Regulatory', 'Regulatory & Compliance Guides'],
  ['B2B', 'B2B Brand Partnership Guides'],
];
for (const [cat, heading] of blogGroups) {
  const inCat = posts.filter((p) => p.category === cat).sort((a, b) => a.slug.localeCompare(b.slug));
  const lines = [];
  if (cat === 'Sourcing') lines.push(item('Blog Overview', `${ORIGIN}/blog`, 'all sourcing and engineering articles'));
  for (const p of inCat) {
    lines.push(item(p.title, `${ORIGIN}/blog/${byBlogSlug.get(p.slug).slug}`, `${cat} reference article`));
  }
  section(heading, lines);
}

const text = out.join('\r\n') + '\r\n';
writeFileSync(OUT, text, 'utf8');
console.log(`[generate-llms] wrote public/llms.txt (${Buffer.byteLength(text)} bytes, ${linkUrls.size} unique links, ${serviceSlugs.length} service pages)`);
