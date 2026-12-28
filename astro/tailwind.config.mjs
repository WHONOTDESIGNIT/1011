import { fontFamily } from 'tailwindcss/defaultTheme';

export default {
  content: ['./src/**/*.{astro,html,js,jsx,mdx,ts,tsx}'],
  theme: {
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
        // 内容级版心 = global.css :root 的 --max-w-content（1382px）
        '6xl': 'var(--max-w-content)',
      },
      colors: {
        // 色值全部引用 src/styles/tokens.css 的色彩令牌（单一事实源）
        brand: {
          50: 'var(--color-brand-50)',
          100: 'var(--color-brand-100)',
          200: 'var(--color-brand-200)',
          300: 'var(--color-brand-300)',
          400: 'var(--color-brand-400)',
          500: 'var(--color-brand-500)',
          600: 'var(--color-brand-600)',
          700: 'var(--color-brand-700)',
          800: 'var(--color-brand-800)',
          900: 'var(--color-brand-900)',
          primary: 'var(--color-brand-500)',
          'primary-100': 'var(--color-brand-300)',
          'primary-50': 'var(--color-brand-100)',
          'blue-200': 'var(--color-blue-200)',
          'blue-400': 'var(--color-blue-400)',
          'blue-800': 'var(--color-blue-800)',
          'bright-50': 'var(--color-bright-50)',
          'cream-100': 'var(--color-cream-100)',
          'cream-50': 'var(--color-cream-50)',
        },
        neutral: {
          50: 'var(--color-gray-50)',
          100: 'var(--color-gray-100)',
          200: 'var(--color-gray-200)',
          300: 'var(--color-gray-300)',
          400: 'var(--color-gray-400)',
          500: 'var(--color-gray-500)',
          600: 'var(--color-gray-600)',
          700: 'var(--color-gray-700)',
          800: 'var(--color-gray-800)',
          900: 'var(--color-gray-900)',
        },
        // slate 色板映射到 token：500/900/950 保原值，其余归并 neutral 灰阶
        slate: {
          50: 'var(--color-gray-50)',
          100: 'var(--color-gray-100)',
          200: 'var(--color-gray-200)',
          300: 'var(--color-gray-300)',
          400: 'var(--color-gray-400)',
          500: 'var(--color-slate-500)',
          600: 'var(--color-gray-600)',
          700: 'var(--color-gray-700)',
          800: 'var(--color-gray-800)',
          900: 'var(--color-ink-900)',
          950: 'var(--color-slate-950)',
        },
        ink: {
          900: 'var(--color-ink-900)',
        },
        // 语义层（--ishine-*）：组件写语义，主题写实值
        ishine: {
          surface: {
            page: 'var(--ishine-surface-page)',
            raised: 'var(--ishine-surface-raised)',
            sunken: 'var(--ishine-surface-sunken)',
            tint: 'var(--ishine-surface-tint)',
            'tint-deep': 'var(--ishine-surface-tint-deep)',
            warm: 'var(--ishine-surface-warm)',
            brand: 'var(--ishine-surface-brand)',
            'brand-hover': 'var(--ishine-surface-brand-hover)',
            'brand-deep': 'var(--ishine-surface-brand-deep)',
            'brand-dark': 'var(--ishine-surface-brand-dark)',
            inverse: 'var(--ishine-surface-inverse)',
          },
          text: {
            strong: 'var(--ishine-text-strong)',
            heading: 'var(--ishine-text-heading)',
            body: 'var(--ishine-text-body)',
            muted: 'var(--ishine-text-muted)',
            subtle: 'var(--ishine-text-subtle)',
            brand: 'var(--ishine-text-brand)',
            'on-dark': 'var(--ishine-text-on-dark)',
            'on-dark-muted': 'var(--ishine-text-on-dark-muted)',
            'on-dark-subtle': 'var(--ishine-text-on-dark-subtle)',
            caution: 'var(--ishine-text-caution)',
          },
          line: {
            default: 'var(--ishine-line-default)',
            strong: 'var(--ishine-line-strong)',
            subtle: 'var(--ishine-line-subtle)',
            brand: 'var(--ishine-line-brand)',
          },
          accent: {
            ember: 'var(--ishine-accent-ember)',
            umber: 'var(--ishine-accent-umber)',
          },
        },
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
