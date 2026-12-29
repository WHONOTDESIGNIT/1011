# RUNBOOK · 构建与守卫故障排查

本文件记录"构建/守卫失败时先查什么"，避免直接改守卫逻辑。
新增条目请注明日期与触发原因。

---

## 1. 依赖构建产物的守卫失败时，先查 `astro/dist/`

**症状**：`check-llms.mjs`、`check-llms-specs.mjs`、`verify-baseline.mjs`、`check-jsonld.mjs` 报错说某个文件/页面不存在或数量不符。

**原因**：这些守卫读的是 `astro/dist/` 里的构建产物。`dist/` 是 `.gitignore` 的产物目录，可能为空或残缺。

**检查顺序**（按此顺序做，不要跳步）：

```powershell
# 1. dist 是否存在且非空
Test-Path astro/dist
(Get-ChildItem astro/dist -Recurse -File -Filter *.html | Measure-Object).Count
# 期望：约 3285 个 .html（随内容增长，见 scripts/baseline.json 的 htmlTotal）

# 2. 若为 0 或明显偏少 → 重建，不要改守卫
cd astro
npm run build
```

**已知实例**：2026-10-20 发现 `astro/dist` 为 0 文件，当时 `check-llms.mjs` 无法本地执行。原因是产物目录被清空，不是守卫逻辑错误。**未找到自动删除 dist 的脚本**，推测为某次构建中断或手动清理。

**判断准则**：守卫报"某个产物不存在"时，先怀疑产物，再怀疑守卫。守卫本身有独立的正反测试（见第 2 节），不要用改守卫的方式绕过产物缺失。

---

## 2. 守卫和规则的自测方法

改 `ops/seo/clean_check.py` 或新增守卫前，先跑正反测试，确认改动真的生效且没有过度放行。

### `clean_check.py`（提交前钩子）

```powershell
# 正向：真实私有 IP 应被抓
# 注意：本文件本身要能通过 R6，所以地址在运行时拼接，不写字面量。
$a = '10' + '.0.0.1'
$b = '192' + '.168.1.50'
"host: $a`nhost: $b" | Set-Content ops/seo/_probe.txt -Encoding utf8
python ops/seo/clean_check.py ops/seo/_probe.txt
# 期望：2 处命中，exit 1

# 反向：语义化版本不应被误伤
"version: ^10" + ".7.6" | Set-Content ops/seo/_probe.txt -Encoding utf8
python ops/seo/clean_check.py ops/seo/_probe.txt
# 期望：0 命中，exit 0

Remove-Item ops/seo/_probe.txt -Force
```

**路径级白名单的存在意义**：`astro/public/llms.txt` 的职责包含公开联系方式，R5 邮箱规则必然命中。白名单收窄到「文件 + 规则 + 具体值」，放行的是那一个已声明的联系邮箱，不是整个文件。新增白名单必须同样收窄，并附上"为什么不能放宽到文件级"的理由。

验证白名单没有放宽成文件级通行证（同样不写字面量地址，运行时拼接）：

```powershell
Copy-Item astro/public/llms.txt astro/public/llms.txt.bak
$r = 'rogue' + '@somebody-plc.com'
"rogue: $r" | Add-Content astro/public/llms.txt -Encoding utf8
python ops/seo/clean_check.py astro/public/llms.txt
# 期望：仍命中这个未声明的地址（只有已声明的那个联系邮箱被放行）
Move-Item astro/public/llms.txt.bak astro/public/llms.txt -Force
```

### `check-llms-coverage.mjs`（llms.txt 覆盖守卫）

```powershell
# 正向
cd astro; node scripts/check-llms-coverage.mjs        # 期望 exit 0

# 反向：塞一个不存在的 slug
"- [bogus](https://iplmanufacturer.com/blog/does-not-exist)" | Add-Content public/llms.txt -Encoding utf8
node scripts/check-llms-coverage.mjs                  # 期望 exit 1 并点名该 slug
```

---

### 色彩主题守卫（`check-theme-tokens.mjs` / `check-built-colors.mjs` / `check-page-tokens.mjs`）

**一条命令跑全部正反自测（推荐，20 个用例）**：

```powershell
cd astro
npm run selftest:theme-guards
# 期望最后一行：[selftest-theme] ✓ 全部 20 个正反用例符合预期
```

自测在系统临时目录造样本，不碰真实 `src/` 和 `dist/`，测完自动清理。

**单条手动验证（正向 + 反向）**：

```powershell
cd astro
# 反向：产物里塞一个 Tailwind 默认 sky 色 hex，应 exit 1 并点名文件
$probe = 'node_modules/.cache/built-color-probe'
New-Item -ItemType Directory -Force -Path "$probe/_astro" | Out-Null
'.bg-sky-600{background-color:#0284c7}' | Set-Content "$probe/_astro/probe.css" -Encoding ascii
node scripts/check-built-colors.mjs $probe
# 期望 exit 1（报告 #0284c7 色板外）；测完删除
Remove-Item $probe -Recurse -Force

# 正向：清掉坏样本后放回合法色板色值，应 exit 0
```

**`check-page-tokens.mjs` 报「只发现 N 个独立页」**：
该守卫从 `src/pages` 自动找「不含 `<BaseLayout` 标签」的路由页（不靠手工名单），
要求数量 ≥ `MIN_EXPECTED`（当前 7）。若你有意把某个独立页迁回 BaseLayout 导致数量下降，
在核对其它独立页仍正常内联令牌后，同步下调该下限；若是误删了 `<BaseLayout` 或删了页面，先恢复页面。

**构建链位置**：`check-theme-tokens.mjs` 在最前（扫 `src/`）；`check-built-colors.mjs` 紧跟 `astro build`
（只扫 `dist/**/*.css` 外部样式表，秒级完成）；`check-page-tokens.mjs` 在 `flatten-html.mjs` 后（读扁平 `.html`）。

---

## 3. 提交时钩子拦截的处理原则

`ops/seo/git-hooks/pre-commit` 调用 `clean_check.py --staged`，只扫**暂存文件**（刻意如此：全量扫描会让人开始加 `--no-verify`）。

**处理顺序**：

1. 先看命中项是真问题还是规则误报。
2. 真问题 → 改文件。
3. 规则误报 → **修正则精度**，不要用 `--no-verify` 绕过。
4. 规则本身正确但内容合法（如公开联系邮箱）→ 加**路径级 + 规则级 + 值级**白名单。
5. `--no-verify` 仅作最后手段，且 commit message 必须写明「为什么这是合法内容」与「规则为什么暂时无法修正」。

**已知历史**：

| 日期 | 情况 | 处理 |
|---|---|---|
| 2026-10-20 | `llms.txt` 的公开联系邮箱触发 R5，导致每次触碰该文件都要 `--no-verify` | 加三级白名单，不再需要绕过 |
| 2026-10-20 | R6 私有 IP 正则的 `10` 分支只匹配 3 段，把 `package.json` 里 `^10.7.6` 当私有 IP 拦下 | 修正为统一 4 段匹配 |

---

## 4. 不要做的事

- 不要为了让构建通过而放宽守卫的判定条件 —— 守卫失败通常是对的。
- 不要手工编辑 `astro/dist/_redirects`（构建期整体覆盖，见 `scripts/flatten-html.mjs` 注释）。
- 不要在不确认 `dist/` 状态的情况下重跑单条守卫并下结论。

---

## 5. meta-length 棘轮红掉（标题超标数 > 基线）

**症状**：Netlify 构建失败，报 `❌ 标题/描述长度比基线更差：标题超标 N > 基线 M（+K）`。

**先分清是谁引入的**：棘轮比的是 `astro/scripts/baseline.json` 里的 `metaLength`，
而这个数是**上一次有人跑 `--update` 时**的实测值。合并后红掉，通常不是当前分支的错，
而是先合进来的另一个 PR 越界了。

```powershell
# 本分支与 main 的差异：谁带来了越界标题
git -C <repo> fetch origin
git -C <repo> log --oneline HEAD..origin/main
git -C <repo> diff --name-status HEAD origin/main
```

**已确认的根因（2026-12-14）**：`astro/src/lib/seo-title.ts` 的 `buildFinalTitle()`
曾用 `candidate.length <= TITLE_MAX`（**字符数**）决定是否追加 ` | iShine`，
而守卫 `check-meta-length.mjs` 量的是**显示宽度**（CJK 记 2）。
韩/日文标题字符数远小于 60，于是被追加 9 宽的尾缀，最终宽度 64 / 63 冲破 60。
即：**任何 CJK 新文章都会踩这个坑**，不是个别标题写得不好。

现已改为按显示宽度判断（`displayWidth`）。该条件只会比旧条件更严格，
只会取消「加了尾缀就超 60 宽」的尾缀，取消后宽度仍 ≥ 52，
所以**超标数只降不升**，不存在把棘轮推坏的风险。

**处理顺序**：

1. 先按上面确认越界内容来自哪个提交。
2. 修**生成逻辑**（`seo-title.ts`）而不是改守卫 —— 守卫判定是对的。
3. 同步改镜像实现 `astro/scripts/audit-titles.mjs`（它不 import TS，是逐字镜像），
   否则 `--preview` 会继续给出与线上不一致的预测。
4. 只有在内容确实必须更长时，才用 `npm run check:meta-length -- --update` 更新基线，
   并在提交信息里写明理由 —— 这是棘轮唯一的合法出口。

**预防**：

- `ops/seo/git-hooks/pre-push` 会跑 `astro/scripts/check-new-titles.mjs`（源级、秒级），
  拦住**本次改动新引入**的越界博客标题。它不设基线、不管存量。
- 它覆盖不到 `messages/*.json` 与 `src/pages/**` 的标题改动 —— 这类改动推送前请跑完整构建。
- **不要合并 deploy preview 为红的 PR**。棘轮是部署闸门，preview 红就说明合进去会挂线上。

### AI 契约与发现层守卫（`check-llms-format.mjs` / `check-business-schema.mjs` / `check-agent-discovery.mjs`）

三者均为纯 Node、零外部依赖守卫，前两个读 `dist/`，第三个同时查 `public/.well-known/` 与 `dist/` 一致性：

```bash
cd astro
node scripts/check-llms-format.mjs        # 期望 exit 0
node scripts/check-business-schema.mjs    # 期望 exit 0（需已构建 dist）
node scripts/check-agent-discovery.mjs    # 期望 exit 0
```

处置原则（遵守本手册「不改守卫绕过」）：

- 报「缺入口/缺工具/体量越界」：先查 `scripts/generate-llms.mjs`、`generate-llms-full.mjs` 或 `src/data/agent-contract.json` 是否过期，再查构建链是否先跑 `generate-llms`、`flatten-html` 后跑 `generate-llms-full`。
- 报「`model` 与公开编码不一致」：检查是否只改了官网文案而没同步 MCP 公开编码裁定。当前公开编码为 8 个（含业主 2026-12-28 公开的 Alpha=`SKN005`、Venus=`SKN010`），其余型号应为 `null` 且 Schema 不带 `model`。
- 报「`Golden` 出现在 JSON-LD」：多半是产品目录/徽标多语种翻译残留旧名；页面可见文案修正或 ItemList 名称用契约干净名回退，**不要放宽 JSON-LD 禁词正则**。
- 官方规范校验（离线可选）：ARD 官方仓库 `conformance-test manifest <ard.json 路径>`；JSON Schema 校验注意官方 `mcpcard-schema.json` 与 `ard-entry.schema.json` 的主体在 `$defs` 下，AJV 校验时务必引用 `#/$defs/ServerCard` 等具体子 schema 并跑负向样本。
