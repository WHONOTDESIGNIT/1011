# 官方 MCP Registry 发布通道（feat/mcp-registry-publish）

> **Owner**：WHONOTDESIGNIT（业主）　**执行**：本仓库内的 agent（根会话）
> **创建**：2026-12-31　**最后更新**：2026-12-31
> **状态**：仓库改动已就绪待业主本地合入；发布本身卡在「域名归属证明」这一件业主手上动作。

---

## 1. 目标

把自家 MCP（`https://ishine-mcp.netlify.app/mcp`，实测 14 个工具）提交进**官方 MCP Registry**
（`registry.modelcontextprotocol.io`），让买家侧 agent 通过标准目录发现 iShine。全程免费，无付费项。

## 2. 已查证事实（附命令/来源）

| 事实 | 证据 |
|---|---|
| Registry 现行 API 为 v0.1：`POST /v0.1/publish`（Bearer）、`POST /v0.1/auth/{dns,http,github-at,github-oidc}`、`POST /v0.1/validate`（匿名可用） | `GET https://registry.modelcontextprotocol.io/openapi.json` |
| publish 载荷必须是 **ServerJSON**（`$schema` 用日期版本 URI）；SEP-2127 的 `v1/server-card.schema.json` 被判「invalid schema URL format」 | `POST /v0.1/validate` 打本站现有 card → `{"valid":false,"issues":[..."invalid schema URL format: .../v1/server-card.schema.json"]}`；换成 `2025-12-11/server.schema.json` → `{"valid":true,"issues":[]}` |
| DNS 证明：TXT 放**根域名**（像 SPF，不能放 `_mcp` 之类选择器），值格式 `v=MCPv1; k=ed25519; p=<base64 公钥>` | registry 源码 `internal/api/handlers/v0/auth/dns.go`（`commonWrongSelectors` 注释与探测逻辑）、`internal/api/handlers/v0/auth/common.go` 的 `MCPProofRecordPattern` |
| HTTP 证明：Registry 抓 `https://<域名>/.well-known/mcp-registry-auth` | registry 源码 `internal/api/handlers/v0/auth/http.go`（`fetchKeyOnce` 的 URL 拼装） |
| 签名消息绑定 Registry URL：`mcp-registry-domain-v2\n<registry>\n<method>\n<domain>\n`；`signed_timestamp` 需带 `v2:` 前缀；时间窗 ±15 秒 | `internal/domainproof/proof.go`、`internal/api/handlers/v0/auth/common.go` |
| DNS 认证授予的命名空间 = 域名反写：`com.iplmanufacturer/*` 及子域 | `common.go` 的 `BuildPermissions(domain, includeSubdomains=true)` |
| DNS 通道当前阻塞点（实测） | `POST /v0.1/auth/dns` → 401 `failed to lookup DNS TXT records: lookup iplmanufacturer.com. on 34.118.224.10:53: no such host` |
| HTTP 通道当前阻塞点（实测） | `POST /v0.1/auth/http` → 401 `HTTP 404: failed to fetch key from https://iplmanufacturer.com/.well-known/mcp-registry-auth` |
| 线上 MCP 实测 **14** 个工具（含 `submit_agent_feedback`），main 上快照写 13 | 现场 `tools/list`（2026-12-31）对 `astro/src/data/agent-contract.json` |
| mcp.directory 会**自动发现官方 Registry** 的条目；其人工提交强制要求 GitHub 仓库 URL | `https://mcp.directory/submit` 正文 |
| mcp.so 提交为一次性付费 $69（Standard）/ $99（Boost） | `https://mcp.so/submit` 正文 |
| Smithery 的 MCP Proxy、API、账号与 CLI 已于 2026-10-31 停用，目录改由 Arcade.dev 托管 | `https://smithery.ai/` 顶部公告 |

## 3. 本轮改动（分支 `feat/mcp-registry-publish`）

- 新增 `astro/public/.well-known/mcp/server.json`：Registry ServerJSON（schema 2025-12-11），由 `generate-discovery.mjs` 生成。
- 新增 `astro/public/.well-known/mcp-registry-auth`：HTTP 证明记录，**只含公钥**；私钥不在本仓库。
- `astro/public/_headers`：为上述两个路径补 Content-Type 与 CORS 规则。
- `astro/scripts/generate-llms.mjs`：`llms.txt` 增加 registry server.json 条目。
- `astro/src/data/agent-contract.json`：按线上重新同步（13 → 14 工具，公开只读 8 → 9）。
- `astro/scripts/check-agent-discovery.mjs`：新增两条 fail-closed 检查（新文件必须在 dist 中存在、`_headers` 必须有对应规则）。

**为什么不改守卫**：守卫把 SEP-2127 card 的 `$schema` 钉死为 v1 URI，这是 card 自身的语义；
Registry 拒收的是「把 card 当 publish 载荷」这一用法。解法是**新增一份 Registry 载荷**，而不是改 card 语义或放松守卫。

## 4. 私钥保管（待业主裁定）

ed25519 私钥（32 字节 seed，hex）存放在**仓库外**的机器状态目录
（`_machine/registry-proof/ed25519-seed.hex`，与本仓库同级、不入库、不入日志）。
公钥指纹：`ed25519:N24OdK+k`。
若私钥丢失，则无法再以 `com.iplmanufacturer` 命名空间发布；轮换需同时改 DNS TXT 与 HTTP 证明文件两处。

## 5. 待业主动作

1. **加一条 DNS TXT（推荐，最快）**：在 Netlify DNS 为 `iplmanufacturer.com` 加 TXT（根域名，无选择器），
   值为 `v=MCPv1; k=ed25519; p=N24OdK+kT7CfDdPwB0VgpdOpjnT2uipS92uD2LRNAGc=`。
   DNS 通道不依赖网站上线，加上后即可发布。
2. **或：本地合入本分支 PR**：证明文件随站点上线后，HTTP 通道自动可通（同样可发布）。
3. 私钥另存一份到业主自己的密码管理器。

## 6. 未实测 / 假设

- 未实测：发布后在各目录的实际可见度与收录时延；mcp.directory 自称人工审核 24 小时内。
- 未实测：PulseMCP、mcpmarket 的提交通道与是否免费（Cloudflare / Vercel 挑战拦截本机探测）。
- 假设：Registry 允许同一域名下的多个 server name（源码只校验命名空间前缀，未见重名限制证据）。
