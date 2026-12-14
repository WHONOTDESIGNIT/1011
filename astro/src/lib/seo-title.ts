// seo-title — 全站统一 <title> 规范化（SEO 审计整改，2026-09-04）
//
// 目标：避免“单一单词 / 过短”标题。页面上层（pages / MDX / i18n 文案）仍只提供
// 页面专属标题，SeoHead 在最终渲染前调用 buildFinalTitle() 自动补全品牌尾缀，
// 统一收敛为「页面标题 | iShine」，并遵守 50–60 字符（含端点）目标区间：
//   - 标题已含品牌词（iShine，不区分大小写）→ 原样返回，防止重复补尾；
//   - 拼接后**显示宽度** ≤ TITLE_MAX(60) → 补 " | iShine"；
//   - 拼接后显示宽度会超过 60 → 不补，保持原样（超长由 audit-titles 脚本标记，人工压缩）；
//   - 内部工具页（admin/upload）通过 SeoHead 的 appendBrand=false 关闭。
// 品牌尾缀不做本地化，全语言统一 "| iShine"（品牌词惯例不翻译）。
//
// 注意：scripts/audit-titles.mjs 不 import 本模块（Node 无法直接跑 TS），
// 改为扫描构建产物 dist/*.html 的 <title> 实测输出 + --preview 模式读取
// messages/MDX 源文本计算预期结果，判定阈值（TITLE_MIN/TITLE_MAX）与下方常量保持一致。

export const BRAND_SUFFIX = '| iShine';
/** 目标标题宽度下限（含端点，显示宽度单位）：低于此值虽已带品牌，仍建议做关键词富化（需人工逐条确认文案） */
export const TITLE_MIN = 50;
/** 目标标题宽度上限（含端点，显示宽度单位）：拼接结果不得超过该值，超出则放弃补尾避免被 SERP 截断 */
export const TITLE_MAX = 60;

const BRAND_RE = /ishine/i;

/**
 * 显示宽度：CJK / 全角字符记 2，其余记 1。
 *
 * 必须与 scripts/check-meta-length.mjs 的 width() 逐字一致 —— 守卫按**宽度**判定
 * 标题是否越界，本模块若按字符数判断，两者会在韩/日/泰/阿拉伯等语言上分叉。
 * （2026-12-14 修复的正是这一处：见 buildFinalTitle 内注释。）
 */
export function displayWidth(s: string): number {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0;
    const wide =
      (c >= 0x1100 && c <= 0x115f) || // Hangul Jamo
      (c >= 0x2e80 && c <= 0xa4cf) || // CJK radicals … Yi
      (c >= 0xac00 && c <= 0xd7a3) || // Hangul syllables
      (c >= 0xf900 && c <= 0xfaff) || // CJK compat
      (c >= 0xfe30 && c <= 0xfe6f) || // CJK compat forms
      (c >= 0xff00 && c <= 0xff60) || // fullwidth forms
      (c >= 0xffe0 && c <= 0xffe6) ||
      (c >= 0x20000 && c <= 0x3fffd); // CJK ext
    n += wide ? 2 : 1;
  }
  return n;
}

/**
 * 规范化页面标题。返回最终应写入 <title>/og:title/twitter:title 的字符串。
 * 永不返回 null/undefined（空输入返回 ''）。
 */
export function buildFinalTitle(title?: string | null): string {
  if (!title) return '';
  const cleaned = title.replace(/\s+/g, ' ').trim();
  // 已含品牌词（任意位置）→ 跳过，避免 “… | iShine | iShine”
  if (BRAND_RE.test(cleaned)) return cleaned;
  const candidate = `${cleaned} ${BRAND_SUFFIX}`;
  // 宽度保护（2026-12-14 修复）：必须按**显示宽度**判断，不能用 candidate.length。
  // 守卫 check-meta-length.mjs 量的是宽度（CJK 记 2），此前这里用字符数：
  // ko 源标题 34 字符 / 55 宽、ja 源标题 29 字符 / 54 宽，字符数远小于 60，
  // 于是被追加 9 宽的 " | iShine"，最终 64 / 63 冲破 TITLE_MAX，Netlify 部署红掉。
  //
  // 安全性：显示宽度恒 ≥ 字符数，所以新条件只会比旧条件**更严格** ——
  // 只会取消"加了尾缀就超 60 宽"的尾缀，绝不会新增尾缀；
  // 被取消后宽度 = 原宽 − 9 > 51，即 ≥ 52，仍在 [TITLE_MIN, TITLE_MAX] 区间内。
  // 因此标题超标计数**只降不升**，不会把棘轮推向更差。
  if (displayWidth(candidate) <= TITLE_MAX) return candidate;
  return cleaned;
}
