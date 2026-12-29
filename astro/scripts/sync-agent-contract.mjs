#!/usr/bin/env node
/**
 * sync-agent-contract.mjs — 从线上官方 MCP 拉取公开契约快照，写入 src/data/agent-contract.json
 *
 * 用途：让 llms-full.txt、llms.txt 和 Schema.org 中的公开平台编码与能力契约文件和线上 MCP 工具同源。
 * 生成的 JSON 提交进官网仓库，Netlify 构建官网本身不依赖 MCP 在线状态。
 *
 * 安全与限流约束（fail-closed）：
 *  - 不带任何价格 API Key 请求 get_factory_pricing，确认返回 authorized === false；
 *  - 遵守线上 mcpGuard 匿名限流（突发 8 次/5s、30 次/60s）：工具调用间隔 800ms，遇到 429 按 Retry-After 退避重试；
 *  - 生成物禁止出现退役型号旧名 Golden 或出厂价区间；
 *  - 业主 2026-12-28 21:16 裁定公开 Alpha=SKN005、Venus=SKN010；若线上 MCP 尚未重新部署（返回 null），
 *    按业主裁定显式覆盖并在 provenanceNotes 中如实记录来源（绝不伪称线上已返回）。
 *
 * 用法：
 *   node scripts/sync-agent-contract.mjs                 # 实时抓取线上 MCP
 *   node scripts/sync-agent-contract.mjs --from <json>   # 从已有快照文件离线生成（复验用）
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASTRO = join(HERE, '..');
const OUT_PATH = join(ASTRO, 'src', 'data', 'agent-contract.json');
const DEFAULT_ENDPOINT = 'https://ishine-mcp.netlify.app/mcp';
const ENDPOINT = (process.env.MCP_PUBLIC_ENDPOINT || DEFAULT_ENDPOINT).replace(/\/+$/, '');

// 2026-12-28 21:16 业主公开裁定（Superseded 早前隐藏 SKN005 / SKN010 规则）
const OWNER_PUBLIC_CODES = { alpha: 'SKN005', venus: 'SKN010' };
const FORBIDDEN_SUBSTRINGS = ['Golden'];
const GOLDEN_RE = /golden\s*luxury/i;
const FUZZY_PRICE_RE = /\$\s?\d+(?:\.\d+)?\s*(?:~|–|—)\s*\$?\s?\d+(?:\.\d+)?/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function assertClean(label, value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  for (const bad of FORBIDDEN_SUBSTRINGS) {
    if (text.includes(bad)) throw new Error(`${label}: contains forbidden token "${bad}"`);
  }
  if (GOLDEN_RE.test(text)) throw new Error(`${label}: contains retired model name`);
  if (FUZZY_PRICE_RE.test(text)) {
    throw new Error(`${label}: contains an unauthenticated fuzzy price range`);
  }
}

function toolAccess(name) {
  if (name === 'get_factory_pricing') return 'api-key-header';
  if (name === 'submit_custom_project_brief' || name === 'submit_mockup_revision') return 'api-key-write';
  if (name === 'submit_pricing_application') return 'public-intake-write';
  if (name === 'check_application_status') return 'public-token-read';
  return 'public';
}

function parseRpcBody(raw) {
  if (raw.includes('data:')) {
    const events = raw.split(/\r?\n\r?\n/);
    const parsed = [];
    for (const ev of events) {
      const dataLines = ev.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart());
      if (!dataLines.length) continue;
      try { parsed.push(JSON.parse(dataLines.join('\n'))); } catch { /* ignore keep-alive */ }
    }
    const result = [...parsed].reverse().find((p) => p && typeof p === 'object' && ('result' in p || 'error' in p)) || parsed[parsed.length - 1];
    if (result) return result;
  }
  return JSON.parse(raw);
}

async function rpc(endpoint, method, params, id, { retries = 4 } = {}) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
      signal: AbortSignal.timeout(25000),
    });
    if (res.status === 429 || res.status >= 500) {
      if (attempt === retries) {
        const rawErr = await res.text();
        throw new Error(`MCP HTTP ${res.status} on ${method} after retries: ${rawErr.slice(0, 200)}`);
      }
      const retryAfter = Number(res.headers.get('retry-after'));
      const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 5000 * (attempt + 1);
      console.warn(`[sync-agent-contract] HTTP ${res.status} on ${method}; retrying in ${waitMs}ms`);
      await sleep(waitMs);
      continue;
    }
    const raw = await res.text();
    if (!res.ok) throw new Error(`MCP HTTP ${res.status} on ${method}: ${raw.slice(0, 200)}`);
    const payload = parseRpcBody(raw);
    if (payload.error) throw new Error(`MCP RPC error on ${method}: ${JSON.stringify(payload.error)}`);
    return payload.result;
  }
  throw new Error(`Unreachable RPC failure for ${method}`);
}

function parseToolJson(res, name) {
  const text = res?.content?.[0]?.text;
  if (typeof text !== 'string') throw new Error(`Tool ${name} returned no text content`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Tool ${name} returned non-JSON text: ${text.slice(0, 120)}`);
  }
}

async function fetchLive(endpoint) {
  const init = await rpc(endpoint, 'initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'ishine-site-contract-sync', version: '1.0' },
  }, 1);
  await sleep(500);
  const toolList = await rpc(endpoint, 'tools/list', {}, 2);
  await sleep(500);
  let nextId = 10;
  const call = async (name, args = {}) => {
    const out = parseToolJson(await rpc(endpoint, 'tools/call', { name, arguments: args }, nextId++), name);
    await sleep(800); // stay well below anonymous burst limit (8 per 5s)
    return out;
  };

  const listProducts = await call('list_products');
  const bySlug = {};
  for (const p of listProducts.products || []) {
    bySlug[p.slug] = await call('get_product', { model: p.slug });
  }
  const factoryProbe = await call('get_factory_pricing', { model: 'lumi-2' });
  if (factoryProbe.authorized !== false) {
    throw new Error('Refusing to write snapshot: get_factory_pricing did not return authorized=false');
  }
  const orderTerms = await call('get_order_terms');
  const returnPolicy = await call('get_return_policy');
  const certifications = await call('get_certifications');
  const companyProfile = await call('get_company_profile');
  const pricingAccessGuide = await call('get_pricing_access_guide');
  const customProjectGuide = toolList.tools.some((t) => t.name === 'get_custom_project_guide')
    ? await call('get_custom_project_guide')
    : null;

  return {
    syncedAt: new Date().toISOString(),
    sourceEndpoint: endpoint,
    protocolVersion: init.protocolVersion,
    serverInfo: init.serverInfo,
    instructions: init.instructions,
    tools: toolList.tools,
    calls: {
      list_products: listProducts,
      get_product_by_slug: bySlug,
      get_order_terms: orderTerms,
      get_return_policy: returnPolicy,
      get_certifications: certifications,
      get_company_profile: companyProfile,
      get_pricing_access_guide: pricingAccessGuide,
      get_custom_project_guide: customProjectGuide,
      get_factory_pricing_unauthorized: factoryProbe,
    },
  };
}

function buildContract(s, endpointOverride) {
  const c = s.calls;
  const listProducts = c.list_products;
  const bySlug = c.get_product_by_slug;
  const slugs = (listProducts.products || []).map((p) => p.slug);
  if (!slugs.length || slugs.some((slug) => !bySlug?.[slug]?.product)) {
    throw new Error('Snapshot is missing full get_product payloads for every catalog slug');
  }

  const provenanceNotes = [];
  const liveCodesAtSync = {};
  const products = slugs.map((slug) => {
    const full = bySlug[slug];
    const prod = { ...full.product };
    liveCodesAtSync[slug] = prod.platform_code ?? null;
    if (OWNER_PUBLIC_CODES[slug]) {
      if (prod.platform_code !== OWNER_PUBLIC_CODES[slug]) {
        provenanceNotes.push(`product ${slug}: platform_code set to "${OWNER_PUBLIC_CODES[slug]}" per owner public ruling 2026-12-28 21:16 (live MCP returned ${prod.platform_code === null ? 'null' : prod.platform_code} at sync time; MCP source updated and pending Netlify redeploy).`);
      }
      prod.platform_code = OWNER_PUBLIC_CODES[slug];
    }
    return {
      ...prod,
      suitability_and_safety: full.suitability_and_safety ?? null,
      warranty: full.warranty ?? null,
      how_to_get_images: full.how_to_get_images ?? null,
    };
  });

  const certifications = JSON.parse(JSON.stringify(c.get_certifications));
  const fdaClearance = certifications.fda_510k_clearance;
  if (fdaClearance && Array.isArray(fdaClearance.covered_models)) {
    fdaClearance.covered_models = fdaClearance.covered_models.map((m) =>
      typeof m === 'string' && m.includes('Alpha') && m.includes('platform code confidential')
        ? 'SKN005 (Alpha, covered at platform level under K222537)'
        : m
    );
    if (liveCodesAtSync.alpha !== 'SKN005') {
      provenanceNotes.push('certifications.fda_510k_clearance.covered_models Alpha label normalized to "SKN005 (Alpha, covered at platform level under K222537)" to remove the superseded "platform code confidential" wording.');
    }
  }

  const listMeta = { ...listProducts };
  delete listMeta.products;

  const tools = s.tools.map((t) => ({
    name: t.name,
    title: t.title || t.name,
    description: t.description || '',
    inputSchema: t.inputSchema || { type: 'object', properties: {} },
    annotations: t.annotations || null,
    access: toolAccess(t.name),
  }));

  const counts = {
    totalToolCount: tools.length,
    publicReadOnlyToolCount: tools.filter((t) => t.access === 'public').length,
    publicIntakeWriteToolCount: tools.filter((t) => t.access === 'public-intake-write').length,
    publicStatusToolCount: tools.filter((t) => t.access === 'public-token-read').length,
    protectedPricingToolCount: tools.filter((t) => t.access === 'api-key-header').length,
    apiKeyWriteToolCount: tools.filter((t) => t.access === 'api-key-write').length,
  };

  const contract = {
    schemaVersion: 1,
    contractVersion: s.serverInfo?.version || '0.2.0',
    syncedAt: s.syncedAt,
    mcpEndpoint: (endpointOverride || s.sourceEndpoint || ENDPOINT).replace(/\/+$/, ''),
    protocolVersion: s.protocolVersion,
    serverInfo: s.serverInfo,
    instructions: s.instructions,
    provenanceNotes,
    liveCodesAtSync,
    toolAccessCounts: counts,
    authorityPolicy: {
      commercialAndPolicyAuthority: 'For AI-to-AI pre-screening, live official MCP tool outputs and formal written quotations / signed quality agreements are authoritative for specs availability flags, MOQ and printing rules, return and warranty terms, certification status, naming boundaries and the pricing-key qualification workflow.',
      technicalSpecsAuthority: 'Public IPL energy, flash-count, window and wavelength values are cross-checked against astro/messages/en.json productDetail specs (L0 source).',
      staticPageDriftNotice: 'Static English product pages publish one indicative unit-price range for reference per site pricing policy; public MCP tools never return factory prices. Factory EXW price tiers are only returned by key-protected get_factory_pricing (and models without numeric BOM prices, such as Wooden / Eirene, still require an email quotation even with a key). Formal signed quotations and quality agreements override indicative ranges and reference terms.',
      pricingAccess: 'Plan A: get_factory_pricing requires an iShine-issued pricing API key in HTTP header (Authorization: Bearer <key> or x-api-key). Buyers apply directly via MCP tool submit_pricing_application (owner Maurice reviews manually, typically 1-2 business days, approval not guaranteed) and track via check_application_status with application_id + claim_token.',
      statefulness: 'The MCP transport is stateless HTTP per request, but business state is persisted: submit_pricing_application stores lead records in Netlify Blobs (ishine-mcp-leads) with hashed email/token indexes and hashed IP rate-limit counters, and sends notification emails via SMTP. Key-gated write tools submit_custom_project_brief and submit_mockup_revision also persist project/revision records and email the iShine team (they require an active pricing API key in HTTP headers). None of these write tools are side-effect-free. Deletion requests are handled manually by email.',
      nullHandling: 'Null or unconfirmed fields must remain unconfirmed. Never estimate null neutral full-set weights, custom prices, MOQ reductions, certification grant dates or exclusive rights. Publishing a platform code does not expand K222537 clearance scope.',
      bindingDocuments: 'Formal written quotation (30-day validity unless stated otherwise) and signed quality agreement govern each confirmed order.',
    },
    tools,
    listProductsMeta: listMeta,
    products,
    orderTerms: c.get_order_terms,
    returnPolicy: c.get_return_policy,
    certifications,
    companyProfile: c.get_company_profile,
    pricingAccessGuide: c.get_pricing_access_guide,
    customProjectGuide: c.get_custom_project_guide || null,
    factoryPricingGate: c.get_factory_pricing_unauthorized,
  };

  assertClean('agent-contract', contract);
  return contract;
}

const args = process.argv.slice(2);
const fromIdx = args.indexOf('--from');

let snapshot;
if (fromIdx !== -1) {
  const file = resolve(process.cwd(), args[fromIdx + 1]);
  snapshot = JSON.parse(readFileSync(file, 'utf8'));
  if (!snapshot.calls?.get_product_by_slug) throw new Error(`Snapshot at ${file} is missing get_product_by_slug map`);
} else {
  snapshot = await fetchLive(ENDPOINT);
}

const contract = buildContract(snapshot, process.env.MCP_PUBLIC_ENDPOINT ? ENDPOINT : undefined);
const out = JSON.stringify(contract, null, 2).replace(/\n/g, '\r\n') + '\r\n';
writeFileSync(OUT_PATH, out, 'utf8');
console.log(`[sync-agent-contract] wrote src/data/agent-contract.json (${Buffer.byteLength(out)} bytes, ${contract.products.length} products, ${contract.tools.length} tools, counts=${JSON.stringify(contract.toolAccessCounts)})`);
