export const SUPPORTED_LANGUAGES = ["en", "tr", "ro", "ar", "es", "fr", "ru", "he", "fa", "el", "pt-BR", "pt-PT", "nl", "id", "th", "pl", "ja", "ko", "cs", "vi", "de", "it"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export interface LanguageMeta {
  /** 语言代码（Astro 路由前缀 / getRelativeLocaleUrl 使用） */
  code: string;
  /** 国旗对应的国家代码（ISO 3166-1 alpha-2；旗面以 base64 PNG 内联在 LanguageSwitcher 的 CSS 规则表里，public/images/flags/ 已于 2026-10-14 删除） */
  countryCode: string;
  /** 英文名称 */
  label: string;
  /** 语种原生名称（弹窗内展示） */
  nativeName: string;
  /** 当前站点是否已启用该语言（仅启用语言可点击切换） */
  enabled: boolean;
}

// 数组顺序 = LanguageSwitcher 弹窗的展示顺序（.ls-grid 是两列 grid，默认行优先：1-2 一行、3-4 一行……）。
// 左列（上→下）：English · עברית · Română · Ελληνικά · 한국어 · Čeština · Nederlands · Español (España) · Português (Brasil) · Bahasa Indonesia · Tiếng Việt
// 右列（上→下）：Türkçe · Русский · Polski · Italiano · 日本語 · Deutsch · العربية · Français · Português (Portugal) · ไทย · فارسی
// 2026-12-25 新增 हिन्दी：enabled=false = 「即将上线」占位（不生成 /hi/ 路由，FLAG_CCS 仍需补国旗规则）。
// 若调整或新增语言，请同步 LanguageSwitcher.astro 的 FLAG_CCS 与国旗 CSS 规则表；面板行数由条目数决定（23 项 = 12 行）。
export const LANGUAGE_CONFIG: LanguageMeta[] = [
  { code: "en",    countryCode: "us", label: "English",     nativeName: "English",                enabled: true },
  { code: "tr",    countryCode: "tr", label: "Turkish",     nativeName: "Türkçe",                 enabled: true },
  { code: "he",    countryCode: "il", label: "Hebrew",      nativeName: "עברית",                  enabled: true },
  { code: "ru",    countryCode: "ru", label: "Russian",     nativeName: "Русский",                enabled: true },
  { code: "ro",    countryCode: "ro", label: "Romanian",    nativeName: "Română",                 enabled: true },
  { code: "pl",    countryCode: "pl", label: "Polish",      nativeName: "Polski",                 enabled: true },
  { code: "el",    countryCode: "gr", label: "Greek",       nativeName: "Ελληνικά",               enabled: true },
  { code: "it",    countryCode: "it", label: "Italian",     nativeName: "Italiano",               enabled: true },
  { code: "ko",    countryCode: "kr", label: "Korean",      nativeName: "한국어",                  enabled: true },
  { code: "ja",    countryCode: "jp", label: "Japanese",    nativeName: "日本語",                  enabled: true },
  { code: "cs",    countryCode: "cz", label: "Czech",       nativeName: "Čeština",                enabled: true },
  { code: "de",    countryCode: "de", label: "German",      nativeName: "Deutsch",                enabled: true },
  { code: "ar",    countryCode: "sa", label: "Arabic",      nativeName: "العربية",                enabled: true },
  { code: "nl",    countryCode: "nl", label: "Dutch",       nativeName: "Nederlands",             enabled: true },
  { code: "es-ES", countryCode: "es", label: "Spanish (Spain)", nativeName: "Español (España)", enabled: true },
  { code: "fr",    countryCode: "fr", label: "French",      nativeName: "Français",               enabled: true },
  { code: "pt-BR", countryCode: "br", label: "Portuguese (Brazil)", nativeName: "Português (Brasil)", enabled: true },
  { code: "pt-PT", countryCode: "pt", label: "Portuguese (Portugal)", nativeName: "Português (Portugal)", enabled: true },
  { code: "id",    countryCode: "id", label: "Indonesian",  nativeName: "Bahasa Indonesia",       enabled: true },
  { code: "th",    countryCode: "th", label: "Thai",        nativeName: "ไทย",                    enabled: true },
  { code: "vi",    countryCode: "vn", label: "Vietnamese",  nativeName: "Tiếng Việt",             enabled: true },
  { code: "fa",    countryCode: "ir", label: "Persian",     nativeName: "فارسی",                  enabled: true },
  // 2026-12-25：印度语先以「即将上线」占位（enabled: false），国旗已上线；
  // 启用（enabled: true）必须与 messages/hi.json、123 篇印地语译文、
  // 守卫列表与基线重测同批提交，否则构建会红。
  { code: "hi",    countryCode: "in", label: "Hindi",       nativeName: "हिन्दी",                  enabled: false },
];

// 国家/地区 → 语言 映射（Edge Function 地理检测用）
export const COUNTRY_LANGUAGE_MAP: Record<string, SupportedLanguage> = {
  TR: "tr",
  ES: "es-ES",
  VN: "vi",
  PT: "pt-PT",
  IT: "it",
  IN: "hi",
};

// 语言 → 区域格式化规则（Intl 日期/时间/数字/货币、时区、日历）
export interface RegionConfig {
  locale: string;
  timeZone: string;
  calendar: string;
  numberingSystem: string;
  currency: string;
}

export const REGION_CONFIG: Record<string, RegionConfig> = {
  "pt-BR": {
    locale: "pt-BR",
    timeZone: "America/Sao_Paulo",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "BRL",
  },
  "pt-PT": {
    locale: "pt-PT",
    timeZone: "Europe/Lisbon",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "EUR",
  },
  ar: {
    locale: "ar-SA",
    timeZone: "Asia/Riyadh",
    calendar: "gregory",
    numberingSystem: "arab",
    currency: "SAR",
  },
  "es-ES": {
    locale: "es-ES",
    timeZone: "Europe/Madrid",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "EUR",
  },
  pl: {
    locale: "pl-PL",
    timeZone: "Europe/Warsaw",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "PLN",
  },
  ja: {
    locale: "ja-JP",
    timeZone: "Asia/Tokyo",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "JPY",
  },
  ko: {
    locale: "ko-KR",
    timeZone: "Asia/Seoul",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "KRW",
  },
  fa: {
    locale: "fa-IR",
    timeZone: "Asia/Tehran",
    calendar: "persian",
    numberingSystem: "arab",
    currency: "IRR",
  },
  el: {
    locale: "el-GR",
    timeZone: "Europe/Athens",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "EUR",
  },
  th: {
    locale: "th-TH",
    timeZone: "Asia/Bangkok",
    calendar: "buddhist",
    numberingSystem: "latn",
    currency: "THB",
  },
  cs: {
    locale: "cs-CZ",
    timeZone: "Europe/Prague",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "CZK",
  },
  vi: {
    locale: "vi-VN",
    timeZone: "Asia/Ho_Chi_Minh",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "VND",
  },
  de: {
    locale: "de-DE",
    timeZone: "Europe/Berlin",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "EUR",
  },
  it: {
    locale: "it-IT",
    timeZone: "Europe/Rome",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "EUR",
  },
  hi: {
    locale: "hi-IN",
    timeZone: "Asia/Kolkata",
    calendar: "gregory",
    numberingSystem: "latn",
    currency: "INR",
  },
};
