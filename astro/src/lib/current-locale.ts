/**
 * 从 URL 推导当前语种；显式传入的语种优先（组件 prop > Astro.currentLocale）。
 *
 * 这条链条原先内联在 LanguageSwitcher.astro 里，国家选择器需要同一套判定，
 * 故抽成共享 helper：语言切换器与国家选择器对「当前语言」的判断必须永远一致。
 * es → es-ES、pt-br → pt-BR、pt-pt → pt-PT，其余按前缀匹配，都与原实现逐字一致。
 */
export function detectLocale(pathname: string, explicit?: string): string {
  if (explicit) return explicit;
  if (pathname.startsWith('/tr')) return 'tr';
  if (pathname.startsWith('/ar')) return 'ar';
  if (pathname.startsWith('/es')) return 'es-ES';
  if (pathname.startsWith('/fr')) return 'fr';
  if (pathname.startsWith('/ru')) return 'ru';
  if (pathname.startsWith('/he')) return 'he';
  if (pathname.startsWith('/pt-br')) return 'pt-BR';
  if (pathname.startsWith('/pt-pt')) return 'pt-PT';
  if (pathname.startsWith('/ro')) return 'ro';
  if (pathname.startsWith('/ko')) return 'ko';
  if (pathname.startsWith('/ja')) return 'ja';
  if (pathname.startsWith('/pl')) return 'pl';
  if (pathname.startsWith('/nl')) return 'nl';
  if (pathname.startsWith('/id')) return 'id';
  if (pathname.startsWith('/fa')) return 'fa';
  if (pathname.startsWith('/el')) return 'el';
  if (pathname.startsWith('/th')) return 'th';
  if (pathname.startsWith('/vi')) return 'vi';
  if (pathname.startsWith('/it')) return 'it';
  return 'en';
}
