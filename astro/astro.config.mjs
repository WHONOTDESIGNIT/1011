import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import rehypeLocaleLinks from './plugins/rehype-locale-links.mjs';

export default defineConfig({
  output: 'static',
  // 【2026-09-17 补】全局站点根 URL。
  // 此前未配置 site → Astro.site 为 undefined，canonical / hreflang / sitemap / JSON-LD 的
  // 绝对 URL 只能靠 process.env.URL 或硬编码域名兜底（全站 34 处硬编码）。配置后有了单一来源。
  // 行为变化一处：Deploy Preview 构建过去会以预览域名生成 canonical，现在统一为生产域名 ——
  // 这正是期望效果（避免预览域名被搜索引擎当作 canonical 收录）。
  site: 'https://iplmanufacturer.com',
  // 本地化文章正文内链补语种前缀（渲染层单点修复，2026-09-12）：
  // 21 语种 × 61 篇正文共 2,972 处内链原本全部指向英文（/blog/<slug>、/products…），
  // 把本地化集群的站内权重与读者单向送回英文。本插件只改渲染结果，不动 1,281 个内容文件，
  // 新文章/新语种自动生效；en 页面一律不动；目标在该语种不存在时不加前缀（保持指英文原页）。
  // 之所以放在 markdown.rehypePlugins：@astrojs/mdx 默认 extendMarkdownConfig = true，
  // 会继承本配置（node_modules/@astrojs/mdx/dist/index.js L51-55、L79）。
  markdown: {
    rehypePlugins: [[rehypeLocaleLinks, {}]],
  },
  // 全站 URL 规范（方案B · Panasonic 风格）：统一无结尾斜杠。
  // 注意：不使用 build.format: 'file' —— Astro 5.18.1 的 i18n fallback 语言首页
  // （/tr、/ro 等 16 个）在 file 格式下无法生成（已知 bug：fallback rewrite 空 body，
  // 仅 Astro 6.2+ 修复，5.x 无补丁）。改为 directory 构建 + scripts/flatten-html.mjs
  // 构建后转换（foo/index.html → foo.html），并生成 dist/_redirects：
  // Netlify 不会自动把 /about 映射到 about.html，需显式 rewrite 规则
  // （/about → /about.html 200；/about/ → /about 301）。
  // trailingSlash: 'never' 声明 URL 永不带尾斜杠，配合内链/canonical/sitemap。
  trailingSlash: 'never',
  // 构建内存优化：Netlify 上 9 语言 × 51 核心页 + 博客并发构建易触发 V8 OOM，
  // 限制单线程构建（build.concurrency=1），与 NODE_OPTIONS=--max-old-space-size=8192 配合避免内存竞争
  build: {
    inlineStylesheets: 'auto',
    concurrency: 1,
  },
  // i18n：默认语言 en（无 URL 前缀），土耳其语与阿拉伯语为第二/第三语言
  // fallback tr/ar → en：未翻译页面在 /tr/、/ar/ URL 下直接渲染英文内容（rewrite，不跳转、无 noindex）
  i18n: {
    defaultLocale: 'en',
    // 西班牙语：URL 前缀 /es/，hreflang 输出 es-ES
    locales: [
      'en',
      'tr',
      'ro',
      'ar',
      { path: 'es', codes: ['es-ES'] },
      'fr',
      'ru',
      'he',
      'fa',
      'el',
      // 葡萄牙语：URL 前缀小写（/pt-br/、/pt-pt/，Netlify Linux 文件系统友好），
      // codes[0] 即内部 locale（pt-BR，currentLocale / messages / 内容目录一致）
      { path: 'pt-br', codes: ['pt-BR'] },
      { path: 'pt-pt', codes: ['pt-PT'] },
      'nl',
      'id',
      'th',
      'pl',
      'ja',
      'ko',
      'cs',
      'vi',
      'de',
      'it',
      'hi',
    ],
    routing: {
      prefixDefaultLocale: false,
      fallbackType: 'rewrite',
    },
    fallback: {
      tr: 'en',
      ro: 'en',
      ar: 'en',
      es: 'en',
      fr: 'en',
      ru: 'en',
      he: 'en',
      fa: 'en',
      el: 'en',
      'pt-br': 'en',
      'pt-pt': 'en',
      nl: 'en',
      id: 'en',
      th: 'en',
      pl: 'en',
      ja: 'en',
      ko: 'en',
      cs: 'en',
      vi: 'en',
      de: 'en',
      it: 'en',
      hi: 'en',
    },
  },
  // 【方案A · 2026-08-21】移除 @astrojs/netlify adapter（根因修复）：
  // output: 'static' 下 adapter 仍会触发 Functions bundling，平台打包 ssr/ssr.mjs
  // 时可能移走/替换 flatten-html.mjs 写入的 dist/_redirects，导致 79 条兜底规则
  // 线上丢失。移除后纯静态发布，_redirects 不再被平台干预。
  // Image CDN 不依赖适配器，改由 netlify.toml [images].remote_images 提供。
  image: {
    // External images use plain <img>, so no domains needed
  },
  integrations: [react({ include: ['**/react/*.tsx'] }), tailwind(), mdx()],
  vite: {
    server: {
      fs: {
        allow: ['..'],
      },
      watch: {
        usePolling: true,
        interval: 500,
      },
    },
  },
});
