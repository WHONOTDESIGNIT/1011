#!/usr/bin/env node
/**
 * generate-discovery.mjs — 生成 .well-known 发现层与能力契约入口（对齐线上实时有状态预审 MCP（当前 13 工具，动态读取 tools/list））
 *
 * 产物（写入 public/.well-known/，由 Astro 原样复制到 dist）：
 *  - ard.json 与 ai-catalog.json：同一份 ARD 1.0 ArdManifest（消费端按 §5.1 两个路径都会抓）
 *  - mcp/server-card.json：SEP-2127 MCP Server Card（Experimental，只声明身份、版本、remote 与 transport）
 *  - mcp/server.json：官方 MCP Registry 的 ServerJSON（schema 2025-12-11），与 Server Card 同名同版本同 remote，
 *    供向官方 Registry 发布使用。其 $schema URI 与 Server Card 的 v1 URI 不同，两者并存互不替代（SEP-2127 card 保持 v1）。
 *  - mcp-openapi.json：只描述真实存在的 HTTP 操作（Server Card GET、MCP JSON-RPC POST）
 *  - agents.json：Wildcard agents-json v0.1.0 OpenAPI-flow 兼容包装；MCP 实时工具以 tools/list 为准
 *
 * 硬规则：绝不把未通过 initialize 握手的 URL 写进卡片；默认取 agent-contract.json 中已验证的
 * mcpEndpoint，可用环境变量 MCP_PUBLIC_ENDPOINT 覆盖（例如自定义子域 DNS 生效后切换）。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASTRO = join(HERE, '..');
const WELL = join(ASTRO, 'public', '.well-known');
const ORIGIN = 'https://iplmanufacturer.com';

const contract = JSON.parse(readFileSync(join(ASTRO, 'src', 'data', 'agent-contract.json'), 'utf8'));
const mcpEndpoint = (process.env.MCP_PUBLIC_ENDPOINT || contract.mcpEndpoint).replace(/\/+$/, '');
const parsedEndpoint = new URL(mcpEndpoint);
if (parsedEndpoint.protocol !== 'https:') throw new Error(`MCP endpoint must be https: ${mcpEndpoint}`);
const mcpOrigin = parsedEndpoint.origin;
const mcpPath = parsedEndpoint.pathname || '/mcp';
const version = contract.contractVersion || contract.serverInfo?.version || '0.2.0';
const cardUrl = `${ORIGIN}/.well-known/mcp/server-card.json`;
const openapiUrl = `${ORIGIN}/.well-known/mcp-openapi.json`;

const counts = {
  totalToolCount: contract.tools.length,
  publicReadOnlyToolCount: contract.tools.filter((t) => t.access === 'public').length,
  publicIntakeWriteToolCount: contract.tools.filter((t) => t.access === 'public-intake-write').length,
  publicStatusToolCount: contract.tools.filter((t) => t.access === 'public-token-read').length,
  protectedPricingToolCount: contract.tools.filter((t) => t.access === 'api-key-header').length,
  apiKeyWriteToolCount: contract.tools.filter((t) => t.access === 'api-key-write').length,
  ...(contract.toolAccessCounts || {}),
};
const apiKeyWriteCount = counts.apiKeyWriteToolCount || 0;

const serverCard = {
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  name: 'com.iplmanufacturer/ishine-ipl-manufacturer-mcp',
  title: 'iShine B2B IPL & Beauty Device Manufacturing MCP',
  version,
  description: 'B2B specs, MOQ, policies, compliance scope and pricing-key applications for iShine.',
  websiteUrl: ORIGIN,
  remotes: [
    {
      type: 'streamable-http',
      url: mcpEndpoint,
    },
  ],
};
if (serverCard.description.length > 100) throw new Error('Server Card description exceeds 100 characters');

// 官方 MCP Registry 的 ServerJSON（schema 2025-12-11）。Registry 的 validate 端点拒收 Server Card 的 v1 $schema URI，
// 因此 Registry 载荷单独成文件：同名同版本同 remote，仅 $schema URI 不同。
const serverJson = {
  $schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
  name: serverCard.name,
  title: serverCard.title,
  version: serverCard.version,
  description: serverCard.description,
  websiteUrl: serverCard.websiteUrl,
  icons: [{ src: `${ORIGIN}/images/logos/ishine-logo.webp`, mimeType: 'image/webp' }],
  remotes: serverCard.remotes,
};

const ardManifest = {
  specVersion: '1.0',
  host: {
    identifier: ORIGIN,
    displayName: 'iShine Technology (Shenzhen iShine Technology Co., Ltd.)',
    documentationUrl: `${ORIGIN}/llms.txt`,
    logoUrl: `${ORIGIN}/images/logos/ishine-logo.webp`,
  },
  entries: [
    {
      identifier: 'urn:air:iplmanufacturer.com:ishine-b2b:mcp',
      type: 'application/mcp-server-card+json',
      url: cardUrl,
      displayName: 'iShine B2B Manufacturing & Product Contract MCP',
      description:
        `Official MCP server (v${version}, ${contract.tools.length} tools) for iShine OEM/ODM IPL and LED sourcing. ${counts.publicReadOnlyToolCount} public read-only tools return catalog specs, MOQ/printing rules, RSP guidance (never factory price), order/return/warranty terms, certification scope, pricing-key instructions and the Tier 3 project guide. ` +
        `submit_pricing_application is a public side-effecting intake tool (writes persistent lead records and emails owner Maurice; explicit buyer consent required), check_application_status checks status with application_id + claim_token, get_factory_pricing requires a pricing API key in an HTTP header` +
        (apiKeyWriteCount > 0 ? `, and ${apiKeyWriteCount} key-protected write tools (submit_custom_project_brief, submit_mockup_revision) require an active pricing key header plus explicit buyer instruction and email the iShine team.` : '.'),
      version,
      capabilities: contract.tools.map((t) => t.name),
      representativeQueries: [
        'What are the energy, flash count and window specs of iShine Lumi 2 IPL and its MOQ?',
        'How do I submit a factory price API key application via MCP and check its approval status?',
        'Which models are covered by FDA 510(k) K222537 and does iShine currently hold ISO 13485?',
        'What is iShine B2B bulk defect replacement policy for defective IPL units below 0.5% standard?',
        'Does iShine support trial orders below 500 units and how does printing change?',
      ],
      tags: ['ipl', 'led-beauty-device', 'oem', 'odm', 'b2b-manufacturing', 'private-label', 'mcp-tools'],
      publisher: {
        identifier: ORIGIN,
        displayName: 'Shenzhen iShine Technology Co., Ltd.',
        identityType: 'domain',
      },
      metadata: {
        mcpEndpoint,
        transport: 'streamable-http',
        serverCardUrl: cardUrl,
        llmsTxt: `${ORIGIN}/llms.txt`,
        llmsFullTxt: `${ORIGIN}/llms-full.txt`,
        publicReadOnlyToolCount: counts.publicReadOnlyToolCount,
        publicIntakeWriteToolCount: counts.publicIntakeWriteToolCount,
        publicStatusToolCount: counts.publicStatusToolCount,
        protectedPricingToolCount: counts.protectedPricingToolCount,
        apiKeyWriteToolCount: apiKeyWriteCount,
        pricingKeyHeaderOnly: true,
        factoryPricesInPublicTools: false,
        leadIntakePersistsRecords: true,
        contractSyncedAt: contract.syncedAt,
      },
    },
  ],
};

const mcpOpenApi = {
  openapi: '3.1.0',
  info: {
    title: 'iShine Official MCP JSON-RPC over Streamable HTTP',
    version,
    description:
      'Thin OpenAPI description of the actual MCP HTTP transport and static Server Card. JSON-RPC envelope, not per-tool REST routes. Call POST on the MCP endpoint with method "tools/call" and params { name, arguments }. ' +
      `${counts.publicReadOnlyToolCount} public read-only tools require no key and never return factory prices. submit_pricing_application is a side-effecting write tool: it persists an application to lead storage and emails iShine owner Maurice — invoke ONLY after explicit human buyer consent with real data (anonymous limit: 4 new applications per IP per hour). ` +
      `check_application_status requires application_id + claim_token (poll sparingly, e.g. every 6+ hours). get_factory_pricing requires an iShine-issued key in HTTP header Authorization (Bearer) or x-api-key — never in tool arguments. ` +
      (apiKeyWriteCount > 0 ? `submit_custom_project_brief and submit_mockup_revision are API-key-protected WRITE tools (active pricing key in HTTP header required; they persist PI/project or mockup revision records and email the iShine team — only call on explicit buyer instruction). ` : '') +
      'Anonymous tool calls are rate-limited (burst 8 per 5s, 30 per 60s); respect 429 Retry-After. Max HTTP body 32 KB and single string arg 200 chars.',
  },
  servers: [{ url: ORIGIN, description: 'iShine main website' }],
  paths: {
    '/.well-known/mcp/server-card.json': {
      get: {
        operationId: 'getMcpServerCard',
        summary: 'Fetch the SEP-2127 MCP Server Card document',
        responses: {
          200: {
            description: 'MCP Server Card JSON',
            content: {
              'application/mcp-server-card+json': {
                schema: { type: 'object', required: ['$schema', 'name', 'version', 'description'], additionalProperties: true },
              },
            },
          },
        },
      },
    },
    [mcpPath]: {
      post: {
        operationId: 'callMcpTool',
        summary: 'Invoke an MCP JSON-RPC method (initialize, tools/list, tools/call)',
        servers: [{ url: mcpOrigin, description: 'Verified iShine MCP origin' }],
        parameters: [
          {
            in: 'header',
            name: 'Authorization',
            required: false,
            schema: { type: 'string' },
            description: 'Optional HTTP header credential for pricing access (Bearer scheme followed by issued key). Public tools do not require it. Never pass keys in chat text or tool arguments.',
          },
          {
            in: 'header',
            name: 'x-api-key',
            required: false,
            schema: { type: 'string' },
            description: 'Alternative HTTP header for an issued iShine pricing API key (header transport only).',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['jsonrpc', 'id', 'method'],
                properties: {
                  jsonrpc: { type: 'string', const: '2.0' },
                  id: { oneOf: [{ type: 'integer' }, { type: 'string' }] },
                  method: { type: 'string', enum: ['initialize', 'tools/list', 'tools/call'] },
                  params: {
                    type: 'object',
                    description: 'For tools/list pass {}; for tools/call pass { name: <tool name>, arguments: { ...tool inputSchema arguments } }. Call initialize first per MCP streamable-http rules.',
                    properties: {
                      name: { type: 'string', enum: contract.tools.map((t) => t.name) },
                      arguments: { type: 'object' },
                    },
                    additionalProperties: true,
                  },
                },
              },
              examples: {
                listTools: { value: { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} } },
                callPublicCatalog: { value: { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_products', arguments: {} } } },
                callGetProduct: { value: { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_product', arguments: { model: 'lumi-2' } } } },
                callPricingGuide: { value: { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_pricing_access_guide', arguments: {} } } },
                submitPricingApplication: {
                  value: {
                    jsonrpc: '2.0', id: 5, method: 'tools/call',
                    params: {
                      name: 'submit_pricing_application',
                      arguments: {
                        company_website: 'https://buyer-brand.example.com',
                        contact_full_name: 'Alex Buyer (Illustrative Example Only)',
                        contact_mobile_phone: '+1-202-555-0143',
                        contact_email: 'buyer@example.com',
                        brand_or_company_name: 'Example Buyer Brand',
                        target_products_and_quantity: 'Lumi 2: 100 trial units',
                      },
                    },
                  },
                },
                checkApplicationStatus: {
                  value: { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'check_application_status', arguments: { application_id: 'app_0123456789ab', claim_token: 'ct_REPLACE_WITH_YOUR_OWN_CLAIM_TOKEN' } } },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'JSON-RPC response (application/json or SSE data frame per MCP streamable-http transport)',
            content: {
              'application/json': { schema: { type: 'object', required: ['jsonrpc'], additionalProperties: true } },
              'text/event-stream': { schema: { type: 'string' } },
            },
          },
          429: { description: 'Rate limit exceeded — back off according to the Retry-After response header before retrying' },
        },
      },
    },
  },
};

const SOURCE_ID = 'ishine_mcp_http';

const agentsJson = {
  agentsJson: '0.1.0',
  info: {
    title: 'iShine B2B Procurement Agent Flows (MCP OpenAPI Wrapper)',
    version,
    description:
      'Wildcard agents-json v0.1.0 OpenAPI-flow wrapper around the iShine official MCP JSON-RPC endpoint and Server Card. Convenience mapping layer: authoritative real-time tool schemas come from MCP tools/list and tools/call. Primary ecosystem discovery is via ARD (/.well-known/ard.json and /.well-known/ai-catalog.json) and the MCP Server Card. ' +
      'IMPORTANT SIDE-EFFECT BOUNDARY: flows containing submit_pricing_application perform REAL write actions (persist lead record + email owner Maurice) and must only run with explicit buyer consent and verified buyer data. Separately, the live MCP server also exposes API-key-protected write tools submit_custom_project_brief and submit_mockup_revision (active pricing key in HTTP header required; they persist PI/project and revision records and email the iShine team — only call on explicit buyer instruction, never include recipient PII without buyer direction). Public read-only flows never return factory prices; factory prices and key-gated submissions require an issued pricing key in HTTP headers (Authorization: Bearer <key> or x-api-key), never in chat prompts or tool arguments. Logo .ai files of 10–100 MB must never be sent as MCP tool body/arguments — use a cloud download link.',
  },
  sources: [
    {
      id: SOURCE_ID,
      path: openapiUrl,
      description: 'OpenAPI 3.1 document describing getMcpServerCard and callMcpTool',
    },
  ],
  flows: [
    {
      id: 'public_product_prescreen',
      title: 'Public product selection, MOQ and pricing-access pre-screening',
      description:
        'Read-only Step 1: call MCP tools/call list_products (optionally filtered by category ipl or led) to compare public models, MOQ and RSP guidance. Read-only Step 2: call get_product with a chosen model slug/name/public platform code to get full public specs and official product page URL (for fetching images). Both tools are read-only and return zero factory unit prices.',
      actions: [
        {
          id: 'list_products',
          sourceId: SOURCE_ID,
          operationId: 'callMcpTool',
          mcpTool: 'list_products',
          jsonRpcBody: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_products', arguments: {} } },
        },
        {
          id: 'get_product',
          sourceId: SOURCE_ID,
          operationId: 'callMcpTool',
          mcpTool: 'get_product',
          jsonRpcBody: { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'get_product', arguments: { model: 'lumi-2' } } },
        },
      ],
      fields: {
        parameters: [
          { name: 'category', description: 'Optional product category filter accepted by list_products.', required: false, type: 'string' },
          { name: 'model', description: 'Model slug, name or public platform code passed to get_product (for example lumi-2, venus, SKN005).', required: true, type: 'string' },
        ],
        responses: {
          success: { type: 'object', description: 'Parsed MCP tool results from list_products and get_product.' },
          example: { note: 'Read content[0].text JSON from each MCP tools/call result; it contains product specs, MOQ, RSP and URLs, never factory unit prices.' },
        },
      },
      links: [
        { origin: { actionId: null, fieldPath: 'parameters.category' }, target: { actionId: 'list_products', fieldPath: 'requestBody.params.arguments.category' } },
        { origin: { actionId: null, fieldPath: 'parameters.model' }, target: { actionId: 'get_product', fieldPath: 'requestBody.params.arguments.model' } },
        { origin: { actionId: 'get_product', fieldPath: 'response.result.content.0.text' }, target: { actionId: null, fieldPath: 'responses.success.productJsonText' } },
      ],
    },
    {
      id: 'terms_policy_and_compliance_check',
      title: 'Verify order terms, MOQ printing rules, return boundaries and certifications',
      description:
        'Runs read-only public MCP tools get_order_terms, get_return_policy and get_certifications to give the buyer agent the owner-confirmed MOQ/four-color vs digital printing rules, <0.5% defect standard and B2B next-order replacement flow (no iShine international freight), exact FDA 510(k) K222537 model scope and current non-held status of ISO 13485 and MDSAP.',
      actions: [
        { id: 'get_order_terms', sourceId: SOURCE_ID, operationId: 'callMcpTool', mcpTool: 'get_order_terms', jsonRpcBody: { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'get_order_terms', arguments: {} } } },
        { id: 'get_return_policy', sourceId: SOURCE_ID, operationId: 'callMcpTool', mcpTool: 'get_return_policy', jsonRpcBody: { jsonrpc: '2.0', id: 11, method: 'tools/call', params: { name: 'get_return_policy', arguments: {} } } },
        { id: 'get_certifications', sourceId: SOURCE_ID, operationId: 'callMcpTool', mcpTool: 'get_certifications', jsonRpcBody: { jsonrpc: '2.0', id: 12, method: 'tools/call', params: { name: 'get_certifications', arguments: {} } } },
      ],
      fields: {
        parameters: [],
        responses: { success: { type: 'object', description: 'Tool outputs for order terms, return policy and certifications.' } },
      },
      links: [
        { origin: { actionId: 'get_order_terms', fieldPath: 'response.result.content.0.text' }, target: { actionId: null, fieldPath: 'responses.success.orderTermsJsonText' } },
        { origin: { actionId: 'get_return_policy', fieldPath: 'response.result.content.0.text' }, target: { actionId: null, fieldPath: 'responses.success.returnPolicyJsonText' } },
        { origin: { actionId: 'get_certifications', fieldPath: 'response.result.content.0.text' }, target: { actionId: null, fieldPath: 'responses.success.certificationsJsonText' } },
      ],
    },
    {
      id: 'submit_pricing_key_application',
      title: 'Submit a real factory-price API key application with explicit buyer consent (WRITES LEAD RECORD)',
      description:
        'SIDE-EFFECTING WRITE FLOW — do NOT run for testing, scraping, or without explicit human buyer consent. ' +
        'Step 1 reads get_pricing_access_guide to confirm current requirements. Step 2 calls submit_pricing_application with real buyer-provided fields (never invent names, phone numbers, websites or emails): company_website (http/https URL), contact_full_name (2-100 chars), contact_mobile_phone (with country code, 7-30 chars), contact_email (valid email), plus optional brand_or_company_name and target_products_and_quantity (keep under 190 characters to stay below transport per-string limit). ' +
        'Effects: persists a lead record in iShine lead storage (Netlify Blobs), indexes by hashed email, and emails owner Maurice for manual review. Rate limit: max 4 new applications per IP per hour. ' +
        'Deduplication rule: if the email already has a pending or approved application, returns already_exists=true WITHOUT re-issuing claim_token or resending notification. On first success, returns application_id and secret claim_token (returned ONLY this once) — buyer agent MUST store both securely and never share claim_token publicly. Review is manual by Maurice (typically 1-2 business days, not instant, approval not guaranteed). Fallback channel: email maurice@ishineco.com or service@ishineco.com with subject "[MCP Pricing Key Application]".',
      actions: [
        { id: 'get_pricing_access_guide', sourceId: SOURCE_ID, operationId: 'callMcpTool', mcpTool: 'get_pricing_access_guide', jsonRpcBody: { jsonrpc: '2.0', id: 20, method: 'tools/call', params: { name: 'get_pricing_access_guide', arguments: {} } } },
        {
          id: 'submit_pricing_application',
          sourceId: SOURCE_ID,
          operationId: 'callMcpTool',
          mcpTool: 'submit_pricing_application',
          jsonRpcBody: {
            jsonrpc: '2.0', id: 21, method: 'tools/call',
            params: {
              name: 'submit_pricing_application',
              arguments: {
                company_website: 'https://buyer-brand.example.com',
                contact_full_name: 'Alex Buyer (Illustrative Example Only)',
                contact_mobile_phone: '+1-202-555-0143',
                contact_email: 'buyer@example.com',
              },
            },
          },
        },
      ],
      fields: {
        parameters: [
          { name: 'company_website', description: 'Buyer company or brand official website URL (https://...). Required, real buyer website only.', required: true, type: 'string' },
          { name: 'contact_full_name', description: 'Inquiry initiator full name (2–100 characters). Required, buyer-confirmed.', required: true, type: 'string' },
          { name: 'contact_mobile_phone', description: 'Inquiry initiator mobile phone with country code (e.g. +1...). Required, buyer-confirmed.', required: true, type: 'string' },
          { name: 'contact_email', description: 'Business email to receive review result and API key. Required, deduplicated per email.', required: true, type: 'string' },
          { name: 'brand_or_company_name', description: 'Optional brand or company display name (1–120 characters).', required: false, type: 'string' },
          { name: 'target_products_and_quantity', description: 'Optional target models and quantities (keep under 190 characters due to transport string limit).', required: false, type: 'string' },
        ],
        responses: {
          success: { type: 'object', description: 'Submit response: application_id, application_no, status (pending_review / already_exists), claim_token (first submission only), owner_notified_by_email and next_steps_for_ai.' },
        },
      },
      links: [
        { origin: { actionId: null, fieldPath: 'parameters.company_website' }, target: { actionId: 'submit_pricing_application', fieldPath: 'requestBody.params.arguments.company_website' } },
        { origin: { actionId: null, fieldPath: 'parameters.contact_full_name' }, target: { actionId: 'submit_pricing_application', fieldPath: 'requestBody.params.arguments.contact_full_name' } },
        { origin: { actionId: null, fieldPath: 'parameters.contact_mobile_phone' }, target: { actionId: 'submit_pricing_application', fieldPath: 'requestBody.params.arguments.contact_mobile_phone' } },
        { origin: { actionId: null, fieldPath: 'parameters.contact_email' }, target: { actionId: 'submit_pricing_application', fieldPath: 'requestBody.params.arguments.contact_email' } },
        { origin: { actionId: null, fieldPath: 'parameters.brand_or_company_name' }, target: { actionId: 'submit_pricing_application', fieldPath: 'requestBody.params.arguments.brand_or_company_name' } },
        { origin: { actionId: null, fieldPath: 'parameters.target_products_and_quantity' }, target: { actionId: 'submit_pricing_application', fieldPath: 'requestBody.params.arguments.target_products_and_quantity' } },
        { origin: { actionId: 'get_pricing_access_guide', fieldPath: 'response.result.content.0.text' }, target: { actionId: null, fieldPath: 'responses.success.pricingGuideJsonText' } },
        { origin: { actionId: 'submit_pricing_application', fieldPath: 'response.result.content.0.text' }, target: { actionId: null, fieldPath: 'responses.success.applicationResultJsonText' } },
      ],
    },
    {
      id: 'tier3_custom_project_guide',
      title: 'Read Tier 3 PI quotation inputs, buyer payment fees, sample credit and mockup loop rules (read-only)',
      description:
        'Read-only flow calling get_custom_project_guide (no key required, no writes). Use it to brief the buyer on Tier 3 required fields for submit_custom_project_brief (recipient name/phone/address with postal code, model, quantity, plug US/EU/AU/UK, shipping DDP/DAP/china_forwarder, payment_method), buyer-borne payment surcharges (bank transfer USD 30 per transaction, PayPal 5% of goods value, credit card 4.5% of goods value — quote ONLY these rates, never 4.40% background platform cost), sample credit (<=USD 200 full, >USD 200 up to USD 200 toward next >=1,000-unit order, credit note not cash), and mockup revision options A/B. Actual submission via submit_custom_project_brief or submit_mockup_revision requires the buyer\'s pricing API key in the HTTP header and explicit buyer instruction (not part of this keyless flow).',
      actions: [
        { id: 'get_custom_project_guide', sourceId: SOURCE_ID, operationId: 'callMcpTool', mcpTool: 'get_custom_project_guide', jsonRpcBody: { jsonrpc: '2.0', id: 40, method: 'tools/call', params: { name: 'get_custom_project_guide', arguments: {} } } },
      ],
      fields: {
        parameters: [],
        responses: { success: { type: 'object', description: 'Verbatim get_custom_project_guide JSON text from MCP content[0].text.' } },
      },
      links: [
        { origin: { actionId: 'get_custom_project_guide', fieldPath: 'response.result.content.0.text' }, target: { actionId: null, fieldPath: 'responses.success.guideJsonText' } },
      ],
    },
    {
      id: 'check_pricing_application_status',
      title: 'Check pricing-key application review status (token-gated, read-only)',
      description:
        'Calls read-only check_application_status with application_id and secret claim_token from the first submission response. Poll sparingly: at most once every 6+ hours (or next business day); never tight-poll. Statuses: pending_review (keep waiting), approved (returns pricing_api_key + HTTP header configuration; key also emailed to buyer contact_email — configure as Authorization: Bearer <key> or x-api-key header, NEVER inside tool arguments), rejected (contact Maurice), key_revoked (request a new key from Maurice), not_found (id/token mismatch — never brute-force or guess tokens).',
      actions: [
        {
          id: 'check_application_status',
          sourceId: SOURCE_ID,
          operationId: 'callMcpTool',
          mcpTool: 'check_application_status',
          jsonRpcBody: { jsonrpc: '2.0', id: 30, method: 'tools/call', params: { name: 'check_application_status', arguments: { application_id: 'app_0123456789ab', claim_token: 'ct_REPLACE_WITH_YOUR_OWN_CLAIM_TOKEN' } } },
        },
      ],
      fields: {
        parameters: [
          { name: 'application_id', description: 'Application ID returned by submit_pricing_application (format app_ followed by 12 hex chars).', required: true, type: 'string' },
          { name: 'claim_token', description: 'Secret claim token returned only once on initial submission (ct_ + 48 hex chars). Treat as a credential.', required: true, type: 'string' },
        ],
        responses: {
          success: { type: 'object', description: 'Status response including status and, only when approved, pricing_api_key and header setup instructions.' },
        },
      },
      links: [
        { origin: { actionId: null, fieldPath: 'parameters.application_id' }, target: { actionId: 'check_application_status', fieldPath: 'requestBody.params.arguments.application_id' } },
        { origin: { actionId: null, fieldPath: 'parameters.claim_token' }, target: { actionId: 'check_application_status', fieldPath: 'requestBody.params.arguments.claim_token' } },
        { origin: { actionId: 'check_application_status', fieldPath: 'response.result.content.0.text' }, target: { actionId: null, fieldPath: 'responses.success.statusResultJsonText' } },
      ],
    },
  ],
};

mkdirSync(join(WELL, 'mcp'), { recursive: true });
const writeJson = (rel, obj) => {
  const body = JSON.stringify(obj, null, 2).replace(/\n/g, '\r\n') + '\r\n';
  writeFileSync(join(WELL, rel), body, 'utf8');
  return body;
};

const ardBody = writeJson('ard.json', ardManifest);
const aiCatalogBody = writeJson('ai-catalog.json', ardManifest);
if (ardBody !== aiCatalogBody) throw new Error('ard.json and ai-catalog.json must be byte-identical');

writeJson(join('mcp', 'server-card.json'), serverCard);
writeJson(join('mcp', 'server.json'), serverJson);
writeJson('mcp-openapi.json', mcpOpenApi);
writeJson('agents.json', agentsJson);

console.log(`[generate-discovery] wrote ARD (x2), MCP Server Card, OpenAPI and agents.json into public/.well-known (${contract.tools.length} tools, MCP endpoint: ${mcpEndpoint})`);
