// URL 路径段 ↔ 内部 locale ↔ hreflang 输出 三层解耦映射：
// 路径段全小写（/pt-br/，Netlify Linux 文件系统友好），
// 内部 locale 保持 BCP 47（pt-BR，与内容目录/messages 一致），
// hreflang 属性值输出 BCP 47（pt-BR，符合规范可读性）。
export const pathToLocale: Record<string, string> = {
  'pt-br': 'pt-BR',
  'pt-pt': 'pt-PT',
  es: 'es-ES',
  hi: 'hi',
};

export const localeToPath: Record<string, string> = {
  'pt-BR': 'pt-br',
  'pt-PT': 'pt-pt',
  'es-ES': 'es',
  hi: 'hi',
};

export const localeToHreflang: Record<string, string> = {
  'pt-BR': 'pt-BR',
  'pt-PT': 'pt-PT',
  'es-ES': 'es-ES',
  hi: 'hi',
};

const PATH_TO_LOCALE: Array<{ prefix: string; locale: string }> = [
  { prefix: 'pt-br', locale: 'pt-BR' },
  { prefix: 'pt-pt', locale: 'pt-PT' },
  { prefix: 'es', locale: 'es-ES' },
  { prefix: 'tr', locale: 'tr' },
  { prefix: 'ro', locale: 'ro' },
  { prefix: 'ar', locale: 'ar' },
  { prefix: 'fr', locale: 'fr' },
  { prefix: 'ru', locale: 'ru' },
  { prefix: 'he', locale: 'he' },
  { prefix: 'fa', locale: 'fa' },
  { prefix: 'el', locale: 'el' },
  { prefix: 'nl', locale: 'nl' },
  { prefix: 'id', locale: 'id' },
  { prefix: 'th', locale: 'th' },
  { prefix: 'pl', locale: 'pl' },
  { prefix: 'ja', locale: 'ja' },
  { prefix: 'ko', locale: 'ko' },
  { prefix: 'cs', locale: 'cs' },
  { prefix: 'vi', locale: 'vi' },
  { prefix: 'de', locale: 'de' },
  { prefix: 'it', locale: 'it' },
  { prefix: 'hi', locale: 'hi' },
];

/**
 * 去掉 URL 里的语种前缀，返回站内的规范路径（en 无前缀）。
 *
 * 为什么不用 astro:i18n 的 getPathByLocale：i18n 回退重写（某语种没有该页面时按英文渲染）
 * 会让 Astro.url.pathname 变成无前缀路径，此时 getPathByLocale 直接抛 i18nNoLocaleFoundInPath。
 * 本模块已经有完整的前缀表，就地判断最稳。
 */
export function stripLocalePrefix(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  for (const { prefix } of PATH_TO_LOCALE) {
    if (clean === `/${prefix}`) return '/';
    if (clean.startsWith(`/${prefix}/`)) return clean.slice(prefix.length + 1);
  }
  return clean;
}
export function getPageLocale(currentLocale: string | undefined, pathname: string): string {
  if (currentLocale) return currentLocale;

  for (const { prefix, locale } of PATH_TO_LOCALE) {
    if (pathname === `/${prefix}` || pathname.startsWith(`/${prefix}/`)) {
      return locale;
    }
  }

  return 'en';
}
