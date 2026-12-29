#!/usr/bin/env node
/**
 * generate-llms-full.mjs — 构建后生成 dist/llms-full.txt（能力契约 + 公开规格卡 + 站点摘选）
 *
 * 为什么在构建后运行：需要 dist 里的静态页正文做干净摘选，并把 public/llms.txt 同步进 dist。
 *
 * 内容边界：
 *  - Part 1 与 Part 2 由 src/data/agent-contract.json（线上 MCP 实时快照（当前 13 工具，数量随 tools/list 动态计算））驱动；
 *  - Part 3 只摘选非产品正文页，逐行过滤模糊价格数字、退役名称、过期认证暗示与旧退换表述；
 *  - Part 4 列出全部英文公开规范 URL（按 locale 前缀过滤，不含尾斜杠与 /en/）。
 *  - llms-full.txt 由官网静态 CDN 分发；体积远超 MCP 单次响应 32 KB 上限，不能作为 MCP 工具返回值传输。
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASTRO = join(HERE, '..');
const DIST = process.env.LLMS_FULL_DIST_DIR ? join(process.env.LLMS_FULL_DIST_DIR) : join(ASTRO, 'dist');
const OUT_DIR = process.env.LLMS_FULL_OUT_DIR ? join(process.env.LLMS_FULL_OUT_DIR) : DIST;
const ORIGIN = 'https://iplmanufacturer.com';

if (!existsSync(DIST)) {
  console.error('[llms-full] dist/ 不存在，请先运行 astro build 与 flatten-html.mjs');
  process.exit(1);
}

const contract = JSON.parse(readFileSync(join(ASTRO, 'src', 'data', 'agent-contract.json'), 'utf8'));
const MCP_ENDPOINT = (process.env.MCP_PUBLIC_ENDPOINT || contract.mcpEndpoint).replace(/\/+$/, '');
const cp = contract.companyProfile;
const certs = contract.certifications;
const fda = certs.fda_510k_clearance;
const guide = contract.pricingAccessGuide;
const rp = contract.returnPolicy;
const counts = {
  totalToolCount: contract.tools.length,
  publicReadOnlyToolCount: contract.tools.filter((t) => t.access === 'public').length,
  publicIntakeWriteToolCount: contract.tools.filter((t) => t.access === 'public-intake-write').length,
  publicStatusToolCount: contract.tools.filter((t) => t.access === 'public-token-read').length,
  protectedPricingToolCount: contract.tools.filter((t) => t.access === 'api-key-header').length,
  apiKeyWriteToolCount: contract.tools.filter((t) => t.access === 'api-key-write').length,
  ...(contract.toolAccessCounts || {}),
};

const FORBIDDEN_TOKENS = ['Golden', 'Fitzpatrick I–V', '15%–25%', '15%-25%', '>2%'];
const GOLDEN_RE = /golden\s*luxury/i;
const FUZZY_PRICE_RE = /\$\s?\d+(?:\.\d+)?\s*(?:~|–|—)\s*\$?\s?\d+(?:\.\d+)?/;

const lines = [];
const push = (...xs) => { for (const x of xs) lines.push(x); };
const cleanInline = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

function scalar(v) {
  if (v === null || v === undefined) return 'unconfirmed (null — do not estimate)';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  return cleanInline(v);
}

function renderObject(obj, indent = 2) {
  const pad = ' '.repeat(indent);
  if (obj === null || obj === undefined) { push(`${pad}- unconfirmed (null)`); return; }
  if (Array.isArray(obj)) {
    if (!obj.length) { push(`${pad}- (empty)`); return; }
    for (const item of obj) {
      if (item !== null && typeof item === 'object') {
        const entries = Object.entries(item).filter(([, v]) => v !== null && v !== undefined && v !== '');
        if (!entries.length) continue;
        const [k0, v0] = entries[0];
        push(`${pad}- ${k0}: ${typeof v0 === 'object' ? '' : scalar(v0)}`.trimEnd());
        if (typeof v0 === 'object') renderObject(v0, indent + 4);
        for (const [k, v] of entries.slice(1)) {
          if (v !== null && typeof v === 'object') {
            push(`${pad}  - ${k}:`);
            renderObject(v, indent + 6);
          } else {
            push(`${pad}  - ${k}: ${scalar(v)}`);
          }
        }
      } else {
        push(`${pad}- ${scalar(item)}`);
      }
    }
    return;
  }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (v === '' || v === undefined) continue;
      if (v !== null && typeof v === 'object') {
        push(`${pad}- ${k}:`);
        renderObject(v, indent + 4);
      } else {
        push(`${pad}- ${k}: ${scalar(v)}`);
      }
    }
    return;
  }
  push(`${pad}- ${scalar(obj)}`);
}

const jsonBlock = (obj) => ['```json', JSON.stringify(obj, null, 2), '```'];

const ACCESS_LABELS = {
  public: 'PUBLIC READ-ONLY — no key required, zero factory prices, no database writes',
  'public-intake-write': 'PUBLIC INTAKE WRITE (SIDE-EFFECTING) — writes a persistent lead record and emails owner Maurice; explicit buyer consent required',
  'public-token-read': 'PUBLIC TOKEN-GATED READ-ONLY — no pricing key required, but needs secret claim_token paired with application_id',
  'api-key-write': 'API-KEY PROTECTED WRITE (SIDE-EFFECTING) — active pricing API key required in HTTP header; persists project brief / mockup revision and emails the iShine team; explicit buyer instruction required',
  'api-key-header': 'API-KEY PROTECTED READ-ONLY — issued pricing key required in HTTP header only',
};

// ---------- Header ----------
push(
  '# iShine Technology — Full B2B Capability Contract, Service Terms Boundaries & Public Specifications',
  '',
  `> Single-document reference for buyer-side AI agents evaluating ${cp.legal_name} (${cp.legal_name_zh}, iShine) for OEM/ODM IPL hair-removal and LED light-therapy beauty devices. Contract version ${contract.contractVersion}; the ${counts.publicReadOnlyToolCount} public read-only MCP tools never return factory unit prices and never write records; factory EXW price tiers are gated behind human-reviewed pricing API keys passed in HTTP headers only. ` +
    'This document is hosted on the static website CDN for bulk text ingestion, and is subordinate to live official MCP tool responses and formal signed quotations / quality agreements.',
  '',
  `- Contract snapshot synced at: ${contract.syncedAt} (source: live official MCP tools/list and tools/call over ${MCP_ENDPOINT}).`,
  `- Curated link index: ${ORIGIN}/llms.txt`,
  `- Supplier profile JSON: ${ORIGIN}/supplier.json`,
  `- Discovery: ${ORIGIN}/.well-known/ard.json and ${ORIGIN}/.well-known/ai-catalog.json -> MCP Server Card ${ORIGIN}/.well-known/mcp/server-card.json`,
  '',
  '---',
  ''
);

if (Array.isArray(contract.provenanceNotes) && contract.provenanceNotes.length) {
  push('Provenance notes for this snapshot:', '');
  for (const n of contract.provenanceNotes) push(`- ${n}`);
  push('', '---', '');
}

// ---------- Part 1 ----------
push('## Part 1 — Capability Contract & Terms-of-Service Boundaries (Pre-Screening Authority)', '');

push('### 1.1 Source-of-truth and conflict resolution rules', '');
for (const [k, v] of Object.entries(contract.authorityPolicy)) {
  push(`- **${k}**: ${v}`);
}
push(
  '- **Verification rule for agents**: Before quoting specs or terms in a supplier shortlist, call the relevant MCP tool. If a static page and this contract differ on commercial policy (pricing visibility, defect threshold, return eligibility, ISO status), treat live MCP tool outputs and this contract as the pre-screening baseline and request written confirmation from iShine sales for the formal quote.',
  '- **Unknown-value rule**: Fields that are null or absent (for example unmeasured neutral full-set gross weights, unquoted custom Pantone MOQ adjustments, below-500 trial unit prices) must be reported as "to be confirmed by iShine", never filled in by interpolation.',
  ''
);

push('### 1.2 Legal identity, factory address and contact routing', '');
renderObject({
  legal_name: cp.legal_name,
  legal_name_zh: cp.legal_name_zh,
  trade_name: cp.trade_name,
  uscc: cp.legal_entity_no,
  identifiers: cp.identity,
  factory_address: cp.factory_address,
  business_model: cp.business_model,
  founded: cp.founded,
  scale_company_reported: cp.scale_company_reported,
  sales_contact: cp.contact.sales_contact,
  service_email: cp.contact.email,
  contact_form: cp.contact.contact_page,
  factory_visit: cp.factory_visit,
}, 2);
push('');

push(`### 1.3 Official MCP tool catalog (${contract.tools.length} tools at sync time) and access model`, '');
push(
  `The server identifies itself as \`${contract.serverInfo?.name}\` version \`${contract.contractVersion}\` (negotiated protocol example: \`${contract.protocolVersion}\`). Transport: streamable-http JSON-RPC POST at the official endpoint with \`Content-Type: application/json\` and \`Accept: application/json, text/event-stream\` (if the response uses SSE framing, parse the JSON from the \`data:\` frame). Call \`initialize\` first, then \`tools/list\` and \`tools/call\`.`,
  '',
  `Access breakdown: ${counts.publicReadOnlyToolCount} public read-only tools, ${counts.publicIntakeWriteToolCount} public side-effecting intake tool, ${counts.publicStatusToolCount} public token-gated status tool, ${counts.apiKeyWriteToolCount} API-key-protected write tool(s), ${counts.protectedPricingToolCount} pricing-key-protected read-only tool.`,
  ''
);
for (const t of contract.tools) {
  const required = t.inputSchema?.required || [];
  const props = Object.entries(t.inputSchema?.properties || {}).map(([k, v]) => {
    const bits = [];
    if (v?.type) bits.push(v.type);
    if (v?.enum) bits.push(`enum: ${v.enum.join('/')}`);
    if (v?.minLength) bits.push(`minLength ${v.minLength}`);
    if (v?.maxLength) bits.push(`schema maxLength ${v.maxLength}`);
    return `${k}${required.includes(k) ? '*' : ''}${bits.length ? ` (${bits.join(', ')})` : ''}`;
  });
  push(`- **${t.name}** (${ACCESS_LABELS[t.access] || t.access}): ${cleanInline(t.description)}`);
  push(`  - Arguments (* = required): ${props.length ? props.join(', ') : 'none — pass empty arguments {}'}`);
}
push(
  '',
  '- **Key transport security**: Once Maurice issues a pricing API key, configure it in the MCP client HTTP headers as `Authorization: Bearer <key>` or `x-api-key: <key>`. Never put the key into JSON-RPC `arguments`, chat prompts, public files or third-party tool payloads. Public tools remain callable without any header.',
  ''
);

push('### 1.3b Transport, anti-abuse and rate-limit boundaries (live mcpGuard rules + measured)', '');
push(
  '- **Anonymous tool-call rate limit**: burst cap of 8 calls per 5 seconds and sustained cap of 30 calls per 60 seconds per client IP (exceeding burst returns HTTP 429; a plain non-JSON 429 body is possible, so check HTTP status before JSON parsing). MCP handshake / tools-list metadata POSTs are separately limited (30 per minute).',
  '- **Pricing-key authenticated callers**: higher tool-call quota (150 calls per 60 seconds). Repeated invalid-key guessing on `get_factory_pricing` (more than 8 failed attempts in 10 minutes) triggers a 15-minute pricing-tool cooldown for that IP.',
  '- **Payload and argument ceilings**: maximum HTTP request body is 32 KB (32,768 characters) — larger bodies get HTTP 413. The transport guard also caps any single string argument at 200 characters: although the `target_products_and_quantity` input schema declares maxLength 500, keep it at or below 190 characters so the guard never rejects it. Do not batch more than 10 `tools/call` requests in one HTTP call.',
  '- **Argument hygiene**: script / SQL / template-injection-like substrings in arguments are rejected and repeated violations temporarily block the client IP. Scanner/bot spoofing user-agents are blocked — use a normal descriptive client user-agent.',
  '- **Backoff rule**: on HTTP 429, honor the `Retry-After` header; if absent, back off at least 5 seconds (exponential backoff with jitter). When enumerating all 15 product cards, space `get_product` calls by at least 800 ms instead of firing parallel bursts.',
  '- **Why llms-full.txt is not an MCP response**: this document is roughly 230 KB, far above the 32 KB MCP function response-body ceiling. Fetch it from the static website URL listed at the top of this file over HTTP/CDN, never by asking an MCP tool to return it inline.',
  ''
);

push('### 1.4 Pricing visibility boundary (Plan A — 2026-12-28 owner ruling)', '');
push(
  '- Public MCP tools NEVER return factory EXW unit prices. Do not infer factory prices from RSP, BOM guesses, third-party listings or static-page price ranges.',
  '- `get_factory_pricing` without a valid key returns `authorized: false` and `error_code: "PRICING_ACCESS_KEY_REQUIRED"` (verified live shape below). It returns no price numbers when unauthorized.',
  '- **Models without numeric BOM prices on the standard sheet**: some models (notably Wooden, and see each card\'s `factory_pricing_access` note in Part 2 for the full set) do NOT have numeric prices on the standard price sheet. For those models `get_factory_pricing` will NOT return numeric prices even with a valid API key — a formal written quotation via `maurice@ishineco.com` is required. Read the `factory_pricing_access` field of each product card rather than assuming every key unlocks a numeric table.',
  '- Suggested retail price (`suggested_retail_price_excl_vat`, RSP) is brand-partner retail guidance excluding VAT — not iShine factory price. Models marked with reference/regular-client RSP notes are explicitly flagged in their `rsp_note`.',
  '- **Static page ranges vs MCP**: static English product pages and `supplier.json` publish one indicative unit-price range (per site pricing policy C-009/P9) for general human reference. Those static ranges are non-binding reference context, not an MCP-authorized factory quote and not a commitment for a specific configuration; MCP public tools still return zero factory prices and `get_factory_pricing` remains key-gated.',
  '- Trial orders below 500 units (e.g. 1–99, 100–300, 301–499) are supported at a lower entry threshold but MUST be separately quoted; they do NOT enjoy 500+ mass-production pricing.',
  ''
);
push(...jsonBlock(contract.factoryPricingGate), '');

push('### 1.5 Three-tier qualification funnel, in-MCP application & status loop, Human-in-the-loop boundaries', '');
push(
  `- **Tier 1 (open public discovery)**: immediate, keyless read-only access to specs, MOQ rules, RSP guidance, order/return terms, certification scope and the Tier 3 project guide via the ${counts.publicReadOnlyToolCount} public read-only tools.`,
  '- **Tier 2 (pricing API key review — now live inside MCP with human approval)**:',
  '  - **PREFERRED channel — call `submit_pricing_application` directly** (side-effecting: creates a real lead record and emails iShine). Call ONLY with explicit human buyer consent and real buyer-provided data — never with invented, placeholder, or test data, and never on behalf of a buyer who has not asked to apply.',
  '  - Required arguments: `company_website` (http/https URL with a dotted hostname, no embedded credentials, max 200 chars), `contact_full_name` (2–100 chars after trim), `contact_mobile_phone` (with country code, 7–30 chars, digits with optional `+` and spacing/parentheses/hyphens), `contact_email` (valid business email, max 120 chars). Optional: `brand_or_company_name` (1–120 chars) and `target_products_and_quantity` (keep ≤190 chars for transport guard). Do not include scripts or SQL fragments in free text.',
  '  - First-submission success response includes `submitted: true`, `application_id` (format `app_` + 12 hex chars), `application_no`, `status: "pending_review"`, and secret `claim_token` (`ct_` + 48 hex chars). **`claim_token` is returned ONLY once on the initial submission.** Store `application_id` and `claim_token` together in secure buyer-side credential storage; never print them in public logs or share them with other buyers.',
  '  - **Per-email deduplication**: if that email already has a pending or approved application, the tool returns `submitted: false, already_exists: true` with the existing `application_id` and status — it does NOT return the previous `claim_token` again and does NOT resend the notification email. If a buyer lost their `claim_token`, they must check their email for an already-issued key or contact iShine by email — never re-submit repeatedly or guess tokens.',
  '  - **Notification & review SLA**: iShine owner Maurice is notified by email immediately and reviews manually. Typical review time is 1–2 business days (human-in-the-loop, NOT instant or automatic); approval is NOT guaranteed. Per-IP submission limit: maximum 4 new applications per hour (`SUBMISSION_RATE_LIMITED` error with `retry_after_seconds` when exceeded).',
  '  - **Tracking — `check_application_status`** (read-only, requires `application_id` + `claim_token`): poll sparingly — no more than once every 6 hours or on the next business day (respect `suggested_next_check_interval_hours`). Possible statuses: `pending_review` (still under manual review), `approved` (response includes `pricing_api_key` and exact `how_to_configure` HTTP header instructions; the key is also emailed to `contact_email`), `rejected` (contact Maurice by email/WhatsApp for context), `key_revoked` (key was revoked — request a replacement from Maurice; revocation takes effect within about 15 seconds of cache TTL), `not_found` (id and token do not match — never brute-force IDs or tokens). Transient storage errors return `temporary_error` with `suggested_retry_after_seconds` (typically 300 s).',
  '  - **Fallback channel (no MCP write preferred)**: email `maurice@ishineco.com` (cc `service@ishineco.com`) with subject `[MCP Pricing Key Application]`, or submit via the `/contact` web form mentioning MCP pricing access.',
  '- **Tier 3 (custom logo / gift-box project, formal PI quotation & free 3D mockup loop — live inside MCP for key-holding buyers)**:',
  '  - `get_custom_project_guide` (public read-only, no key) explains exact PI inputs, buyer-borne payment handling fees, sample-order credit rules and mockup revision options. Verbatim output is included below.',
  '  - **Payment handling fees — CRITICAL QUOTING RULE**: always quote ONLY the unified buyer rates — bank transfer **USD 30 per transaction** (plus any remitting/intermediary bank fees), PayPal payment link **5% of goods value** (total = goods × 1.05), credit card payment link **4.5% of goods value** (total = goods × 1.045). All three surcharges are BORNE BY THE BUYER and listed separately on the PI. Percentages like 4.40% or 0.4% in background explanations are platform cost context ONLY — never quote 4.40% or apply a gross-up formula to buyers.',
  '  - **Sample-order credit policy**: sample/trial goods value ≤ USD 200 is credited in FULL; goods value > USD 200 is credited up to USD 200 — credited as a goods-value deduction (credit note) on the NEXT single bulk order of ≥1,000 units. One-time use (not splittable, not a cash refund); threshold refers to goods value excluding freight, duties and payment surcharges unless otherwise agreed in writing.',
  '  - `submit_custom_project_brief` (**SIDE-EFFECTING WRITE — requires active pricing API key in HTTP header**): submits real recipient name + mobile phone (with country code), full delivery address with postal code, target model, integer quantity, plug (US/EU/AU/UK), shipping term (DDP / DAP / china_forwarder), payment_method (credit_card_link / paypal_link / bank_transfer), and optional `logo_customization`, `gift_box_customization` (default sleeve digital printing if omitted), `logo_download_link` (required for 3D mockup), `notes`. It persists the project brief and emails the iShine team to prepare formal PI quotation and free 3D mockup. Call ONLY on explicit buyer instruction with verified delivery details — recipient PII is real shipping info, not test data.',
  '  - `submit_mockup_revision` (**SIDE-EFFECTING WRITE — requires active pricing API key in HTTP header**): two revision modes in a loop until buyer is satisfied — Option A `revision_mode="feedback"` (buyer revision comments → iShine designer revises → new mockup emailed back) or Option B `revision_mode="client_edited_ai_file"` (buyer supplies cloud download URL of self-edited .ai artwork → iShine checks print/technical feasibility → resumes PI confirmation). Only call after explicit buyer instruction.',
  '- **Free deliverables & editability boundary**: free custom 3D visual mockup(s) with buyer logo plus editable Adobe Illustrator source artwork (`.ai` / vector) so the buyer\'s designer can modify it. Final print separations and production feasibility are confirmed in artwork handoff; the free mockup is a visual design deliverable, not mass-production tooling.',
  '- **Large-file transport boundary**: `.ai` files of 10–100 MB must NEVER be sent as binary/base64 inside MCP tool arguments or HTTP bodies to the MCP function (MCP HTTP body cap is 32 KB and Netlify function binary caps are a few MB). `logo_download_link` and Option B artwork links MUST be shareable cloud download URLs (Google Drive / Dropbox / WeTransfer).',
  ''
);
push(...jsonBlock(guide), '');
if (contract.customProjectGuide) {
  push('Live get_custom_project_guide response (verbatim JSON):', '');
  push(...jsonBlock(contract.customProjectGuide), '');
}

push('### 1.6 Privacy, stateful data retention, deletion / opt-out and transport-statelessness boundary', '');
renderObject(guide.privacy_and_trust_notice, 2);
push(
  '- **Transport stateless vs business stateful**: each HTTP JSON-RPC request is handled statelessly by Netlify functions, BUT `submit_pricing_application` and `check_application_status` operate on persistent business state. Applications are stored in Netlify Blobs (store `ishine-mcp-leads`), indexed by SHA-256 hash of the email address for deduplication, with hashed IP rate-limit counters and hashed claim/review tokens stored server-side (raw `claim_token` is only shown to the caller once). Transactional emails are sent via iShine\'s configured SMTP service.',
  '- **Deletion & correction mechanism**: there is currently NO self-service delete-data MCP tool. Buyers can request deletion or correction of submitted contact/application data at any time by emailing `maurice@ishineco.com` or `service@ishineco.com` (subject reference: their application_no or contact email); iShine processes these manually. Revoking an issued pricing key disables future price lookups within the key-cache TTL (~15 s) without erasing the underlying business correspondence.',
  ''
);

push('### 1.7 MOQ, printing, quotation terms and Incoterms boundary', '');
push(
  '- Standard mass production MOQ is 500 units per model per order and uses high-precision four-color printing on gift-box sleeves (finer color gradation and fidelity).',
  '- Trial/MVP quantities below 500 (1–99, 100–300, 301–499) use digital printing on box sleeves (slightly less fine color gradation than four-color offset printing) and require a separate re-quotation. Sample MOQ is 1 unit.',
  '- Incoterms distinction: the external quotation sheet reference terms below state EXW Shenzhen (Incoterms 2020) excluding international freight and import duties. General logistics services also list FOB Shenzhen / CIF / DDP options on request — for each actual order, the Incoterm and shipping cost responsibility in the signed written quotation govern.',
  '- Payment, lead time and FX clauses below are reference terms from the external quotation sheet; formal quotes carry 30-day validity and confirm the final payment schedule, production lead time and component availability in writing.',
  ''
);
push(...jsonBlock(contract.orderTerms), '');

push('### 1.8 Return, defect-rate, warranty and B2B after-sales boundaries (December 2026 policy)', '');
push(
  `- Policy last updated: ${rp.last_updated || 'December 2026'}. ${rp.policy_version_note || ''}`.trim(),
  '- All bullets in `must_know` and `key_facts` below are rendered directly from the live `get_return_policy` MCP tool response — use them verbatim for pre-screening summaries.',
  ''
);
if (Array.isArray(rp.must_know)) {
  push('Must-know boundaries (verbatim from get_return_policy):', '');
  for (const m of rp.must_know) push(`- ${m}`);
  push('');
}
if (Array.isArray(rp.key_facts)) {
  push('Key facts (verbatim from get_return_policy):', '');
  for (const m of rp.key_facts) push(`- ${m}`);
  push('');
}
if (rp.b2b_bulk_after_sales_flow) {
  push('B2B bulk after-sales flow details:', '');
  renderObject(rp.b2b_bulk_after_sales_flow, 2);
  push('');
}
push(...jsonBlock(rp), '');

push('### 1.9 Certifications, FDA 510(k) scope and lapsed ISO 13485 / MDSAP boundaries', '');
push(
  '- **FDA 510(k) wording**: K222537 is **cleared** ("FDA 510(k) cleared"), never describe it as "approved" or "certified". Clearance covers only the specific platforms/models recorded by FDA, not every iShine model and not every custom private-label variant.',
  `- **Confirmed MCP covered-model list**: ${fda.covered_models.join(' | ')}. For full official listings verify directly in FDA's database (${fda.verify_url}); do not expand scope by assumption. Product-level \`fda_510k.cleared_under_k222537\` flags in Part 2 are model-specific; buyer agents must also cross-check the official FDA record and intended brand/label configuration.`,
  '- **ISO 13485 and MDSAP**: NOT HELD NOW. Both previously expired on 2026-04-03 and were not renewed then, because the factory is relocating to a new address. iShine will formally initiate ISO 13485 and MDSAP certification at the new site after relocation and staff transition are complete. Never promise a specific certificate issue date.',
  '- **Open-to-discuss compliance**: target-market certifications/support (FDA / CE / RoHS / SFDA / MDR / PSE etc.) are open to discuss — an engineering/regulatory collaboration scope, not an assertion that a certificate is already granted.',
  '- **Individual credentials vs company certificates**: internal-auditor training certificates held by individual staff (e.g. Eric An\'s Intertek MDSAP training) are personal training credentials, not company MDSAP certification or third-party auditor accreditation.',
  ''
);
push(...jsonBlock(certs), '');

const codedProducts = contract.products.filter((p) => p.platform_code);
const publicCodeList = codedProducts.map((p) => `${p.name} (${p.slug}) = \`${p.platform_code}\``).join(', ');
push('### 1.10 Naming, public model codes, retired names and scope boundaries', '');
push(
  '- Slug `wooden` is officially named **Wooden**, an iShine original-design model; market replicas vary in quality. Its pre-rename legacy name is retired and must not be used as a search term, keyword or alias (searching the retired legacy name in MCP returns not-found by design).',
  `- **Public platform codes (${codedProducts.length} models, including the owner-publicized Alpha and Venus codes)**: ${publicCodeList}. For all other models \`platform_code\` is \`null\`; refer to them by public model name and slug only, and do not invent internal codes. MCP \`get_product\` accepts a public platform code as \`model\` (for example \`SKN005\` resolves to Alpha, \`SKN010\` resolves to Venus).`,
  '- **Public code != K222537 scope**: publishing a platform code is an identity disclosure, not a regulatory-scope change. Alpha (`SKN005`) is covered at platform level under K222537 (`cleared_under_k222537: true`); Venus (`SKN010`) is NOT in the confirmed K222537 list (`cleared_under_k222537: false`) — always check the per-model flag and official FDA database rather than inferring clearance from having a code.',
  '- **Eirene** is positioned as iShine\'s self-developed battery-powered home-use IPL representative project (an early in-house development case), not a hypersensitive-skin positioning model.',
  '- **Hebe** legacy "Ice tech" wording refers to ICE Contacting (contact-surface cooling description). **Euno** also offers a special 3-interchangeable-head custom SKU quoted on inquiry.',
  '- **LED naming mapping**: external market references 001A -> SLD01, 002A -> SLD02 and F618 -> 3018 may be mentioned by buyers as market references; official product URLs and public specs below govern the iShine catalog listing.',
  ''
);

push('### 1.11 Official MCP server instructions (verbatim snapshot from initialize)', '');
push('```text', contract.instructions, '```', '', '---', '');

// ---------- Part 2 ----------
push('## Part 2 — Full Public Product Specification Cards (15 Models, MCP-Sourced, Zero Factory Prices)', '');
push('Each card is the public payload of `get_product` plus list/catalog metadata. Product images are intentionally not embedded as base64 — fetch the official `product_url` with a web fetch/browser tool.', '');

for (const p of contract.products) {
  push(`### ${p.name} (slug: ${p.slug})`, '');
  push(`- Official URL: ${p.product_url}`);
  push(`- Category: ${p.category}`);
  if (p.tagline) push(`- Tagline: ${cleanInline(p.tagline)}`);
  if (p.description) push(`- Description: ${cleanInline(p.description)}`);
  push(`- Public platform code: ${p.platform_code ? p.platform_code : 'not published (null) — use model name and slug only'}`);
  if (Array.isArray(p.colors) && p.colors.length) push(`- Available standard colors: ${p.colors.join(', ')}`);
  push('', 'Specifications:', '');
  for (const [k, v] of Object.entries(p.specs || {})) {
    if (v !== null && v !== undefined && String(v).trim() !== '') push(`- ${k}: ${cleanInline(v)}`);
  }
  if (Array.isArray(p.features) && p.features.length) {
    push('', 'Features:', '');
    for (const f of p.features) push(`- **${f.title || 'Feature'}**: ${cleanInline(f.description || '')}`);
  }
  if (Array.isArray(p.configuration_grades) && p.configuration_grades.length) {
    push('', `Configuration grades: ${p.configuration_grades.join(' | ')}`);
  }
  push('', 'Commercial & MOQ terms (factory prices excluded by contract):', '');
  for (const [k, v] of Object.entries(p.commercial || {})) {
    if (v === undefined || v === '') continue;
    if (k === 'rsp_note') {
      push(`- rsp_note: ${cleanInline(v)} (rsp_source_type: ${p.commercial.rsp_source_type || 'unspecified'})`);
    } else if (k === 'rsp_source_type') {
      continue;
    } else {
      push(`- ${k}: ${typeof v === 'object' && v !== null ? JSON.stringify(v) : scalar(v)}`);
    }
  }
  push('', 'Weights, compliance, naming & special notes:', '');
  const w = p.neutral_full_set_weight;
  if (w && typeof w === 'object' && w.value_g !== null && w.value_g !== undefined) {
    push(`- Neutral full-set weight: ${w.display || `${w.value_g} g`}${w.packaging_note ? ` (${w.packaging_note})` : ''}`);
  } else if (w !== null && w !== undefined && typeof w !== 'object') {
    push(`- Neutral full-set weight: ${scalar(w)}`);
  } else {
    push('- Neutral full-set weight: NOT confirmed (null in packing-list dataset) — confirm with iShine sales; do not estimate.');
  }
  push(`- FDA 510(k) K222537 flag for this model: ${p.fda_510k?.cleared_under_k222537 ? 'true (within listed K222537 scope)' : 'false (not listed in the confirmed MCP K222537 scope flag)'}`);
  if (p.fda_510k?.note) push(`- FDA scope note: ${cleanInline(p.fda_510k.note)}`);
  push(`- FDA verification URL: ${p.fda_510k?.verify_url || fda.verify_url}`);
  for (const [key, label] of [['naming_note', 'Naming note'], ['url_note', 'URL note'], ['special_case', 'Special case'], ['feature_clarification', 'Feature clarification']]) {
    if (p[key]) push(`- ${label}: ${typeof p[key] === 'string' ? cleanInline(p[key]) : JSON.stringify(p[key])}`);
  }
  if (Array.isArray(p.custom_variants) && p.custom_variants.length) {
    push('- Custom variants:');
    renderObject(p.custom_variants, 4);
  }
  if (p.suitability_and_safety) {
    push('- Suitability and safety:');
    renderObject(p.suitability_and_safety, 4);
  }
  if (p.warranty) push(`- Warranty: ${typeof p.warranty === 'string' ? cleanInline(p.warranty) : JSON.stringify(p.warranty)}`);
  if (p.how_to_get_images) push(`- Product images: ${typeof p.how_to_get_images === 'string' ? cleanInline(p.how_to_get_images) : JSON.stringify(p.how_to_get_images)}`);
  push('', '---', '');
}

// ---------- Part 3: curated clean HTML excerpts ----------
const BAD_LINE_RES = [
  /golden/i,
  /\$\s?\d/,
  /Fitzpatrick\s+I[–\-]V\b/i,
  /15\s*[-–—]\s*25\s*%/,
  />\s*2\s*%/,
  /ISO\s*13485/i,
  /MDSAP/i,
  /cookie|consent preferences/i,
];

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

function extractCleanText(html) {
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  let scope = mainMatch ? mainMatch[1] : html;
  scope = scope
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(?:p|h[1-6]|li|tr|section|div)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n');
  const outLines = [];
  for (const raw of decodeEntities(scope).split('\n')) {
    const line = cleanInline(raw.replace(/<[^>]+>/g, ' '));
    if (line.length < 12 || line.length > 700) continue;
    if (BAD_LINE_RES.some((re) => re.test(line))) continue;
    if (outLines[outLines.length - 1] === line) continue;
    outLines.push(line);
  }
  return outLines.join('\n').slice(0, 4500);
}

function htmlFileForUrl(url) {
  const u = new URL(url);
  const rel = u.pathname.replace(/^\/+/, '');
  if (!rel) return join(DIST, 'index.html');
  const candidates = [join(DIST, rel), join(DIST, `${rel}.html`), join(DIST, rel, 'index.html')];
  return candidates.find((p) => existsSync(p) && statSync(p).isFile()) || null;
}

const serviceSlugs = readdirSync(join(ASTRO, 'src', 'pages', 'services'))
  .filter((f) => f.endsWith('.astro') && f !== 'index.astro')
  .map((f) => f.replace(/\.astro$/, '')).sort();

const excerptPaths = [
  '/about', '/about/company-profile', '/about/manufacturing-capabilities', '/about/quality-control', '/about/brand-story',
  '/services', ...serviceSlugs.map((s) => `/services/${s}`),
];

push('## Part 3 — Curated Website Narrative Excerpts (Non-Product Pages, Hygiene-Filtered)', '');
push('These excerpts summarize engineering and service scope only. Pricing ranges, certification-validity lines and old policy fragments were deliberately filtered out; Parts 1 and 2 above govern those boundaries.', '');

for (const path of excerptPaths) {
  const url = `${ORIGIN}${path}`;
  const file = htmlFileForUrl(url);
  if (!file) continue;
  const excerpt = extractCleanText(readFileSync(file, 'utf8'));
  if (excerpt.length < 200) continue;
  push(`### Excerpt: ${url}`, '', excerpt, '', `Source: ${url}`, '');
}

// ---------- Part 4: English URL directory ----------
const LOCALES = new Set(['tr','ro','ar','es','fr','ru','he','fa','el','pt-br','pt-pt','nl','id','th','pl','ja','ko','cs','vi','de','it','hi','en']);
const siteUrlsFile = join(ASTRO, '..', 'site-urls.txt');
const dirUrls = [];
if (existsSync(siteUrlsFile)) {
  const seen = new Set();
  for (const raw of readFileSync(siteUrlsFile, 'utf8').split(/\r?\n/)) {
    const url = raw.trim();
    if (!url.startsWith(`${ORIGIN}/`)) continue;
    const u = new URL(url);
    const segs = u.pathname.split('/').filter(Boolean);
    if (segs.length && LOCALES.has(segs[0].toLowerCase())) continue;
    if (u.pathname.startsWith('/products/')) continue; // product URLs are already in Part 2 cards
    if (segs[0] === 'admin' || segs[0] === 'api' || ['404', '500', 'index.backup'].includes(u.pathname.slice(1))) continue;
    const cleanUrl = `${ORIGIN}${u.pathname.replace(/\/+$/, '') || ''}` || ORIGIN;
    if (cleanUrl === ORIGIN || seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);
    dirUrls.push(cleanUrl);
  }
  dirUrls.sort();
}

push('## Part 4 — Canonical English Page Directory (Non-Product URLs)', '');
push('All URLs below are canonical English (no locale prefix, no /en/, no trailing slash). Product page URLs are listed in Part 2.', '');
for (const url of dirUrls) push(`- [${url.replace(`${ORIGIN}/`, '') || 'home'}](${url})`);
push('');

// ---------- Hygiene & self-checks before writing ----------
const text = lines.join('\n') + '\n';
for (const bad of FORBIDDEN_TOKENS) {
  if (text.includes(bad)) throw new Error(`[llms-full] generated text contains forbidden token: ${bad}`);
}
if (GOLDEN_RE.test(text)) throw new Error('[llms-full] generated text contains retired model name');
if (FUZZY_PRICE_RE.test(text)) throw new Error('[llms-full] generated text contains fuzzy $ price range');
if (/"authorized"\s*:\s*true/.test(text)) throw new Error('[llms-full] unauthorized factory pricing payload detected');
if (/<script|<\/div>/i.test(text)) throw new Error('[llms-full] raw HTML tags leaked into output');
if (/Fitzpatrick I–IV/.test(text) === false) throw new Error('[llms-full] missing standard Fitzpatrick I–IV reference');
for (const must of ['submit_pricing_application', 'check_application_status', 'SKN005', 'SKN010']) {
  if (!text.includes(must)) throw new Error(`[llms-full] missing required token: ${must}`);
}

const bytes = Buffer.byteLength(text, 'utf8');
if (bytes < 80000 || bytes > 500000) {
  throw new Error(`[llms-full] size ${bytes} bytes outside controlled bounds (80000–500000)`);
}

writeFileSync(join(OUT_DIR, 'llms-full.txt'), text, 'utf8');
copyFileSync(join(ASTRO, 'public', 'llms.txt'), join(OUT_DIR, 'llms.txt'));
console.log(`[llms-full] ✓ dist/llms-full.txt written: ${bytes} bytes (~${Math.round(bytes / 4)} token estimate), 15 product cards, ${dirUrls.length} directory URLs, ${excerptPaths.length} excerpt candidates`);
