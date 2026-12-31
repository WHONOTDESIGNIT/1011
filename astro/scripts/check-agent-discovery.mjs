#!/usr/bin/env node
/**
 * check-agent-discovery.mjs — .well-known 发现层跨文件一致性与安全守卫（无外部依赖）
 *
 * 校验：
 *  1. ARD 1.0 manifest（ard.json 与 ai-catalog.json 字节一致）、urn:air 三段式、url/data 二选一、
 *     representativeQueries 2–5、metadata 仅标量、无未签名的 trustManifest 伪装；
 *  2. MCP Server Card $schema、name 反向域名、description <=100、version 与 ARD 一致、remotes 有效、
 *     不静态越权声明 tools/capabilities；
 *  3. OpenAPI 只含真实 operationId，且 callMcpTool 拼接后的 URL 与 Server Card remotes 完全一致；
 *  4. Wildcard agents.json 结构、参数白名单字段、operationId/sourceId/link actionId 全部可解析；
 *  5. _headers 媒体类型与 CORS、robots.txt Agentmap、SeoHead link rel、禁词卫生；
 *  6. dist 已构建时，对应静态文件在 dist 中真实存在。
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASTRO = join(HERE, '..');
const WELL = join(ASTRO, 'public', '.well-known');
const DIST = join(ASTRO, 'dist');
const ORIGIN = 'https://iplmanufacturer.com';

const problems = [];
const okHttps = (u) => { try { const p = new URL(u); return p.protocol === 'https:'; } catch { return false; } };
const forbidden = (label, obj) => {
  const s = typeof obj === 'string' ? obj : JSON.stringify(obj);
  for (const b of ['Golden']) if (s.includes(b)) problems.push(`${label}: contains forbidden token ${b}`);
  if (/golden\s*luxury/i.test(s)) problems.push(`${label}: contains retired model name Golden Luxury`);
};

function readJson(path, label) {
  if (!existsSync(path)) { problems.push(`missing file: ${label}`); return null; }
  try {
    const obj = JSON.parse(readFileSync(path, 'utf8'));
    forbidden(label, obj);
    return obj;
  } catch (e) {
    problems.push(`${label}: invalid JSON (${e.message})`);
    return null;
  }
}

const ardPath = join(WELL, 'ard.json');
const aiPath = join(WELL, 'ai-catalog.json');
const ard = readJson(ardPath, 'ard.json');
if (existsSync(ardPath) && existsSync(aiPath)) {
  if (readFileSync(ardPath, 'utf8') !== readFileSync(aiPath, 'utf8')) problems.push('ard.json and ai-catalog.json must be byte-identical (ARD §5.1)');
} else if (!existsSync(aiPath)) {
  problems.push('missing ai-catalog.json');
}

const card = readJson(join(WELL, 'mcp', 'server-card.json'), 'mcp/server-card.json');
const openapi = readJson(join(WELL, 'mcp-openapi.json'), 'mcp-openapi.json');
const agents = readJson(join(WELL, 'agents.json'), 'agents.json');

// ---- ARD checks ----
if (ard) {
  if (ard.specVersion !== '1.0') problems.push('ARD specVersion should be "1.0"');
  if (!ard.host || typeof ard.host.displayName !== 'string' || !ard.host.displayName) problems.push('ARD host.displayName required');
  if (ard.host) for (const k of Object.keys(ard.host)) if (!['identifier', 'displayName', 'documentationUrl', 'logoUrl'].includes(k)) problems.push(`ARD host unexpected key: ${k}`);
  if (!Array.isArray(ard.entries) || !ard.entries.length) problems.push('ARD entries must be a non-empty array');
  const ids = new Set();
  for (const [i, e] of (ard.entries || []).entries()) {
    const tag = `ARD entry[${i}]`;
    if (typeof e.identifier !== 'string' || !e.identifier.startsWith('urn:air:')) {
      problems.push(`${tag}: identifier must be urn:air: URI`);
    } else {
      const parts = e.identifier.slice('urn:air:'.length).split(':');
      if (parts.length < 2 || parts.length > 3) problems.push(`${tag}: urn:air must have 2 or 3 colon-separated components after urn:air: (got ${parts.length})`);
      if (parts[0] !== 'iplmanufacturer.com') problems.push(`${tag}: URN publisher must be iplmanufacturer.com (got ${parts[0]})`);
    }
    if (ids.has(`${e.identifier}|${e.version}`)) problems.push(`${tag}: duplicate identifier+version`);
    ids.add(`${e.identifier}|${e.version}`);
    if (typeof e.type !== 'string' || !e.type.includes('/')) problems.push(`${tag}: type must be an IANA media type`);
    if (('url' in e) === ('data' in e)) problems.push(`${tag}: exactly one of url or data must be present`);
    if ('url' in e && !okHttps(e.url)) problems.push(`${tag}: url must be absolute https`);
    if (!Array.isArray(e.representativeQueries) || e.representativeQueries.length < 2 || e.representativeQueries.length > 5) {
      problems.push(`${tag}: representativeQueries must contain 2–5 sample queries`);
    }
    if (e.metadata && typeof e.metadata === 'object') {
      for (const [k, v] of Object.entries(e.metadata)) {
        if (v !== null && !['string', 'number', 'boolean'].includes(typeof v)) problems.push(`${tag}: metadata.${k} must be scalar`);
      }
    }
    if ('trustManifest' in e) problems.push(`${tag}: singular trustManifest is legacy 0.9 — omit unless signed trustManifests used`);
    if ('trustManifests' in e) problems.push(`${tag}: trustManifests should be omitted until real signed attestations exist (avoid unverifiable trust claims)`);
    if (e.publisher && (!e.publisher.identifier || !e.publisher.displayName)) problems.push(`${tag}: publisher requires identifier and displayName`);
    if (e.type === 'application/mcp-server-card+json' && e.url !== `${ORIGIN}/.well-known/mcp/server-card.json`) {
      problems.push(`${tag}: MCP card url should point to Server Card document, got ${e.url}`);
    }
  }
}

// ---- Server Card checks ----
let remoteMcpUrl = null;
if (card) {
  if (card.$schema !== 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json') problems.push('Server Card $schema must be exact v1 URI');
  if (typeof card.name !== 'string' || !/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/.test(card.name)) problems.push('Server Card name must match reverse-DNS namespace/name');
  if (typeof card.description !== 'string' || card.description.length < 1 || card.description.length > 100) problems.push(`Server Card description length must be 1..100 (got ${card.description?.length})`);
  if (typeof card.version !== 'string' || !card.version) problems.push('Server Card version required');
  for (const banned of ['tools', 'capabilities', 'authentication']) {
    if (banned in card) problems.push(`Server Card must not statically declare ${banned} (runtime tools/list governs)`);
  }
  if (!Array.isArray(card.remotes) || !card.remotes.length) problems.push('Server Card remotes must be non-empty');
  else {
    const httpRemotes = card.remotes.filter((r) => r.type === 'streamable-http');
    if (!httpRemotes.length) problems.push('Server Card must include at least one streamable-http remote');
    for (const r of card.remotes) {
      if (!['streamable-http', 'sse'].includes(r.type) || !okHttps(r.url)) problems.push(`Server Card invalid remote: ${JSON.stringify(r)}`);
    }
    remoteMcpUrl = httpRemotes[0]?.url?.replace(/\/+$/, '') || null;
  }
  if (ard?.entries?.[0] && ard.entries[0].version !== card.version) problems.push('ARD entry version must match Server Card version');
}

// ---- OpenAPI checks ----
const operationIds = new Map();
if (openapi) {
  if (typeof openapi.openapi !== 'string' || !openapi.openapi.startsWith('3.')) problems.push('OpenAPI version must start with 3.');
  const methods = ['get', 'post', 'put', 'patch', 'delete'];
  for (const [p, item] of Object.entries(openapi.paths || {})) {
    for (const m of methods) {
      const op = item?.[m];
      if (!op) continue;
      if (!op.operationId) problems.push(`OpenAPI ${m.toUpperCase()} ${p} missing operationId`);
      else if (operationIds.has(op.operationId)) problems.push(`OpenAPI duplicate operationId: ${op.operationId}`);
      else operationIds.set(op.operationId, { method: m, path: p, op });
    }
  }
  const callOp = operationIds.get('callMcpTool');
  if (!callOp) problems.push('OpenAPI missing callMcpTool operation');
  else {
    const srv = callOp.op.servers?.[0]?.url || openapi.servers?.[0]?.url || '';
    const full = `${srv.replace(/\/+$/, '')}${callOp.path}`.replace(/\/+$/, '');
    if (remoteMcpUrl && full !== remoteMcpUrl) {
      problems.push(`OpenAPI callMcpTool full URL (${full}) does not match Server Card remote (${remoteMcpUrl})`);
    }
  }
}

// ---- Wildcard agents.json checks ----
if (agents) {
  if (agents.agentsJson !== '0.1.0') problems.push('agentsJson version must be 0.1.0');
  for (const k of ['title', 'version', 'description']) if (typeof agents.info?.[k] !== 'string') problems.push(`agents.json info.${k} required`);
  if (!Array.isArray(agents.sources) || !agents.sources.length) problems.push('agents.json sources required');
  const sourceMap = new Map();
  for (const s of agents.sources || []) {
    if (!/^[a-z0-9]+(_[a-z0-9]+)*$/.test(s.id)) problems.push(`agents.json source id not snake_case: ${s.id}`);
    sourceMap.set(s.id, s);
    if (typeof s.path === 'string' && s.path.startsWith(`${ORIGIN}/`)) {
      const localRel = s.path.slice(ORIGIN.length + 1);
      if (!existsSync(join(ASTRO, 'public', localRel))) problems.push(`agents.json source path has no matching public file: ${s.path}`);
    }
  }
  const flowIds = new Set();
  for (const f of agents.flows || []) {
    if (!/^[a-z0-9]+(_[a-z0-9]+)*$/.test(f.id)) problems.push(`flow id not snake_case: ${f.id}`);
    if (flowIds.has(f.id)) problems.push(`duplicate flow id: ${f.id}`);
    flowIds.add(f.id);
    if (!f.title || !f.description || !Array.isArray(f.actions)) problems.push(`flow ${f.id} missing required fields`);
    const actionIds = new Set();
    for (const a of f.actions || []) {
      for (const req of ['id', 'sourceId', 'operationId']) if (!a[req]) problems.push(`flow ${f.id} action missing ${req}`);
      if (actionIds.has(a.id)) problems.push(`flow ${f.id} duplicate action id ${a.id}`);
      actionIds.add(a.id);
      const src = sourceMap.get(a.sourceId);
      if (!src) problems.push(`flow ${f.id} action ${a.id} references unknown sourceId ${a.sourceId}`);
      if (src && src.path === `${ORIGIN}/.well-known/mcp-openapi.json` && !operationIds.has(a.operationId)) {
        problems.push(`flow ${f.id} action ${a.id} operationId ${a.operationId} not found in referenced OpenAPI`);
      }
      const mcpTool = a.mcpTool;
      if (mcpTool) {
        const contract = JSON.parse(readFileSync(join(ASTRO, 'src', 'data', 'agent-contract.json'), 'utf8'));
        if (!contract.tools.some((t) => t.name === mcpTool)) problems.push(`flow ${f.id} action ${a.id} mcpTool ${mcpTool} not in MCP tools/list`);
        if (mcpTool === 'submit_pricing_application' && !/consent/i.test(f.description || '')) {
          problems.push(`flow ${f.id} invokes side-effecting submit_pricing_application but description does not require explicit consent`);
        }
      }
    }
    if (!f.fields || !Array.isArray(f.fields.parameters) || typeof f.fields.responses?.success !== 'object') {
      problems.push(`flow ${f.id} fields.parameters and fields.responses.success are required`);
    }
    for (const p of f.fields?.parameters || []) {
      if (!p.name) problems.push(`flow ${f.id} parameter missing name`);
      for (const k of Object.keys(p)) if (!['name', 'description', 'required', 'type'].includes(k)) problems.push(`flow ${f.id} parameter ${p.name} has disallowed key ${k} (Wildcard schema additionalProperties:false)`);
    }
    for (const l of f.links || []) {
      if (!l.origin?.fieldPath || !l.target?.fieldPath) problems.push(`flow ${f.id} link missing fieldPath`);
      for (const side of ['origin', 'target']) {
        const aid = l[side]?.actionId;
        if (aid !== null && aid !== undefined && !actionIds.has(aid)) problems.push(`flow ${f.id} link ${side} references unknown actionId ${aid}`);
      }
    }
  }
}

// ---- 10-tool cross-surface coverage (ARD capabilities & OpenAPI enum) ----
{
  const contract = JSON.parse(readFileSync(join(ASTRO, 'src', 'data', 'agent-contract.json'), 'utf8'));
  const toolNames = contract.tools.map((t) => t.name);
  const ardCaps = ard?.entries?.[0]?.capabilities || [];
  for (const n of toolNames) {
    if (!ardCaps.includes(n)) problems.push(`ARD entry capabilities missing MCP tool: ${n}`);
  }
  const enumTools = openapi?.paths?.[Object.keys(openapi?.paths || {}).find((p) => p !== '/.well-known/mcp/server-card.json') || '/mcp']?.post?.requestBody?.content?.['application/json']?.schema?.properties?.params?.properties?.name?.enum || [];
  for (const n of toolNames) {
    if (!enumTools.includes(n)) problems.push(`OpenAPI tools/call name enum missing MCP tool: ${n}`);
  }
  for (const flowId of ['submit_pricing_key_application', 'check_pricing_application_status']) {
    if (!(agents?.flows || []).some((f) => f.id === flowId)) problems.push(`agents.json missing flow ${flowId}`);
  }
}

// ---- _headers, robots.txt, HTML link relations, dist presence ----
const headersText = existsSync(join(ASTRO, 'public', '_headers')) ? readFileSync(join(ASTRO, 'public', '_headers'), 'utf8') : '';
for (const needle of [
  '/.well-known/ard.json', 'application/ai-catalog+json', '/.well-known/mcp/server-card.json',
  '/.well-known/mcp/server.json', '/.well-known/mcp-registry-auth',
  'application/mcp-server-card+json', 'Access-Control-Allow-Origin: *', 'rel="ard"', 'rel="ai-catalog"',
]) {
  if (!headersText.includes(needle)) problems.push(`public/_headers missing expected rule content: ${needle}`);
}

const robots = readFileSync(join(ASTRO, 'public', 'robots.txt'), 'utf8');
if (!robots.includes(`Agentmap: ${ORIGIN}/.well-known/ard.json`)) problems.push('robots.txt missing Agentmap directive for ARD');

const seoHead = readFileSync(join(ASTRO, 'src', 'components', 'SeoHead.astro'), 'utf8');
if (!seoHead.includes('rel="ard"') || !seoHead.includes('rel="ai-catalog"')) problems.push('SeoHead.astro must emit <link rel="ard"> and <link rel="ai-catalog">');

if (existsSync(DIST)) {
  for (const rel of [
    '.well-known/ard.json', '.well-known/ai-catalog.json', '.well-known/mcp/server-card.json',
    '.well-known/mcp/server.json', '.well-known/mcp-openapi.json', '.well-known/agents.json',
    '.well-known/mcp-registry-auth', '_headers',
  ]) {
    if (!existsSync(join(DIST, rel))) problems.push(`dist missing ${rel}`);
  }
  const distHeaders = existsSync(join(DIST, '_headers')) ? readFileSync(join(DIST, '_headers'), 'utf8') : '';
  if (distHeaders !== headersText) problems.push('dist/_headers differs from public/_headers (Netlify will not see source rules)');
  const indexHtmlPath = join(DIST, 'index.html');
  if (existsSync(indexHtmlPath)) {
    const indexHtml = readFileSync(indexHtmlPath, 'utf8');
    if (!indexHtml.includes('rel="ard"')) problems.push('dist/index.html missing <link rel="ard">');
  }
}

if (problems.length) {
  console.error(`[agent-discovery] ✗ ${problems.length} issue(s):`);
  for (const p of problems) console.error(`  · ${p}`);
  process.exit(1);
}
console.log('[agent-discovery] ✓ ARD 双路径一致且结构合规、Server Card 与 OpenAPI 端点一致、agents.json 引用全部可解析、_headers/robots/link 齐全');
