import { fontFamily } from 'tailwindcss/defaultTheme';

// 白名单色板（theme.colors 替换而非 extend）：
// 默认 Tailwind 调色板（sky/violet/purple/emerald/pink 等）不再出现在本配置里，
// 因此源码里误写这些默认色族时不会编译出色板外 hex；源级守卫同时拦截这些类名防静默丢样式。
//
// 透明度机制（Tailwind 3.3 实测）：
//   · 原语色阶用 rgb(var(--rgb-*) / <alpha-value>) —— 支持 bg-brand-500/20 与 from-*/to-* 渐变；
//   · 语义 ishine 类用 var(--ishine-*) —— 组件直接写语义，规范与守卫禁止对 ishine-* 类加 / 透明度
//     （需要半透明白/墨时请用 tokens.css 里已定义的玻璃/遮罩/薄纱语义令牌）。

const brandScale = {
  50: 'rgb(var(--rgb-brand-50) / <alpha-value>)',
  100: 'rgb(var(--rgb-brand-100) / <alpha-value>)',
  200: 'rgb(var(--rgb-brand-200) / <alpha-value>)',
  300: 'rgb(var(--rgb-brand-300) / <alpha-value>)',
  400: 'rgb(var(--rgb-brand-400) / <alpha-value>)',
  500: 'rgb(var(--rgb-brand-500) / <alpha-value>)',
  600: 'rgb(var(--rgb-brand-600) / <alpha-value>)',
  700: 'rgb(var(--rgb-brand-700) / <alpha-value>)',
  800: 'rgb(var(--rgb-brand-800) / <alpha-value>)',
  900: 'rgb(var(--rgb-brand-900) / <alpha-value>)',
};

const grayScale = {
  50: 'rgb(var(--rgb-gray-50) / <alpha-value>)',
  100: 'rgb(var(--rgb-gray-100) / <alpha-value>)',
  200: 'rgb(var(--rgb-gray-200) / <alpha-value>)',
  300: 'rgb(var(--rgb-gray-300) / <alpha-value>)',
  400: 'rgb(var(--rgb-gray-400) / <alpha-value>)',
  500: 'rgb(var(--rgb-gray-500) / <alpha-value>)',
  600: 'rgb(var(--rgb-gray-600) / <alpha-value>)',
  700: 'rgb(var(--rgb-gray-700) / <alpha-value>)',
  800: 'rgb(var(--rgb-gray-800) / <alpha-value>)',
  900: 'rgb(var(--rgb-gray-900) / <alpha-value>)',
};

export default {
  content: ['./src/**/*.{astro,html,js,jsx,mdx,ts,tsx}'],
  theme: {
    colors: {
      white: 'rgb(var(--rgb-white) / <alpha-value>)',
      // 单黑规则：Tailwind 的 black（含 bg-black/40 等 scrim）统一映射到墨色 --rgb-ink，不再输出 #000000
      black: 'rgb(var(--rgb-ink) / <alpha-value>)',
      transparent: 'transparent',
      current: 'currentColor',
      brand: brandScale,
      gray: grayScale,
      // neutral 保留为 gray 的同值兼容别名（避免无视觉收益的千处类名改写）；新代码用 gray 或 ishine 语义
      neutral: grayScale,
      ink: {
        DEFAULT: 'rgb(var(--rgb-ink) / <alpha-value>)',
        900: 'rgb(var(--rgb-ink-900) / <alpha-value>)',
      },
      // 语义层（--ishine-*）：组件写语义，主题写实值
      ishine: {
        surface: {
          page: 'var(--ishine-surface-page)',
          raised: 'var(--ishine-surface-raised)',
          sunken: 'var(--ishine-surface-sunken)',
          tint: 'var(--ishine-surface-tint)',
          'tint-deep': 'var(--ishine-surface-tint-deep)',
          'tint-strong': 'var(--ishine-surface-tint-strong)',
          warm: 'var(--ishine-surface-warm)',
          brand: 'var(--ishine-surface-brand)',
          'brand-hover': 'var(--ishine-surface-brand-hover)',
          'brand-active': 'var(--ishine-surface-brand-active)',
          'brand-deep': 'var(--ishine-surface-brand-deep)',
          'brand-dark': 'var(--ishine-surface-brand-dark)',
          inverse: 'var(--ishine-surface-inverse)',
          caution: 'var(--ishine-surface-caution)',
          success: 'var(--ishine-surface-success)',
          hover: 'var(--ishine-surface-hover)',
          frosted: 'var(--ishine-surface-frosted)',
          glass: 'var(--ishine-surface-glass)',
        },
        text: {
          strong: 'var(--ishine-text-strong)',
          heading: 'var(--ishine-text-heading)',
          body: 'var(--ishine-text-body)',
          muted: 'var(--ishine-text-muted)',
          subtle: 'var(--ishine-text-subtle)',
          brand: 'var(--ishine-text-brand)',
          'brand-hover': 'var(--ishine-text-brand-hover)',
          'on-dark': 'var(--ishine-text-on-dark)',
          'on-dark-muted': 'var(--ishine-text-on-dark-muted)',
          'on-dark-subtle': 'var(--ishine-text-on-dark-subtle)',
          'on-dark-accent': 'var(--ishine-text-on-dark-accent)',
          'on-brand-muted': 'var(--ishine-text-on-brand-muted)',
          caution: 'var(--ishine-text-caution)',
          'caution-on-dark': 'var(--ishine-text-caution-on-dark)',
          danger: 'var(--ishine-text-danger)',
        },
        line: {
          default: 'var(--ishine-line-default)',
          strong: 'var(--ishine-line-strong)',
          subtle: 'var(--ishine-line-subtle)',
          brand: 'var(--ishine-line-brand)',
          'brand-soft': 'var(--ishine-line-brand-soft)',
          muted: 'var(--ishine-line-muted)',
          caution: 'var(--ishine-line-caution)',
          'caution-strong': 'var(--ishine-line-caution-strong)',
          'on-dark': 'var(--ishine-line-on-dark)',
          'on-dark-strong': 'var(--ishine-line-on-dark-strong)',
        },
        accent: {
          ember: 'var(--ishine-accent-ember)',
          umber: 'var(--ishine-accent-umber)',
        },
      },
    },
    extend: {
      fontFamily: {
        display: ['Syne', ...fontFamily.sans],
        sans: ['Manrope', ...fontFamily.sans],
      },
      maxWidth: {
        xl: '691px',
        '2xl': '806px',
        '3xl': '922px',
        '4xl': '1075px',
        '5xl': '1229px',
        // 内容级版心 = tokens.css 的 --max-w-content（1382px）
        '6xl': 'var(--max-w-content)',
      },
      borderColor: {
        DEFAULT: 'var(--ishine-line-default)',
      },
      ringColor: {
        // Tailwind 内部用 withAlphaValue 处理 ringColor.DEFAULT：纯 var() 会退回默认蓝 rgb(147 197 253/.5)，
        // 必须写带 <alpha-value> 的通道形式（--rgb-brand-500 即 focus-ring 的原语通道）
        DEFAULT: 'rgb(var(--rgb-brand-500) / <alpha-value>)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.8s ease-out forwards',
      },
    },
  },
  plugins: [],
};
