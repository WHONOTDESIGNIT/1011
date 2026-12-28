// iShine 色彩与字体规范 —— scripts/audit-ui.mjs 的样式一致性审计用扁平副本
// 事实源是 src/styles/tokens.css（唯一事实源）；这里是给审计脚本读的拷贝。
// 规范正文：docs/COLOR-THEME-SPEC.md
// 修改设计时，先改 tokens.css，再同步此文件。
export const designTokens = {
  // 品牌阶（紫靛族，亮度严格递减）
  colors: {
    brand50: '#f3f0ff',
    brand100: '#edebfc',
    brand200: '#e8e7ef',
    brand300: '#c6bff8',
    brand400: '#a1ace3',
    brand500: '#563cfa',
    brand600: '#4a2fe0',
    brand700: '#3a28c9',
    brand800: '#1a2175',
    brand900: '#330d6b',
    // 中性阶
    gray50: '#f9fafb',
    gray100: '#f3f4f6',
    gray200: '#e5e7eb',
    gray300: '#d1d5db',
    gray400: '#9ca3af',
    gray500: '#6b7380',
    gray600: '#4b5563',
    gray700: '#374151',
    gray800: '#1f2937',
    gray900: '#111827',
    // 墨 / 正文 / 暖 / 强调 / 提示
    ink: '#020303',
    ink900: '#0f172a',
    textBody: '#333333',
    white: '#ffffff',
    black: '#000000',
    cream50: '#f8f2e8',
    cream100: '#f0e0c3',
    accentEmber: '#bf3918',
    accentUmber: '#35292b',
    warnAmber: '#92400e',
    warnAmberSurface: '#fffbeb',
    warnAmberBorder: '#fde68a',
    slate500: '#64748b',
    slate950: '#020617',
    bright50: '#e7eaf8',
    blue400: '#4a62d3',
  },
  // 字体层级（全局字体栈）
  typography: {
    heading: { family: 'Syne', weight: 400 },
    body: { family: 'Manrope', size: '16px', weight: 400 },
  },
  // 间距规范
  spacing: ['100px', '40px', '24px'],
  // 布局规范
  layout: { maxWidth: '1536px', navHeight: '70px', navTop: '66px' },
};
