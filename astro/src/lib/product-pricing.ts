/**
 * 已公开的模糊价格区间（2026-12-25 业主裁定 P9）。
 *
 * 每个产品对外只显示这一个区间：
 *   下限 = 该产品 5,000 台及以上那一档的单价
 *   上限 = 该产品 1–499 台那一档的单价
 * 币种 USD，EXW 工厂交货，未税。
 *
 * 产品总区间跨该产品的所有对外配置档位取上下沿：
 *   例：Lumi 有医疗级（$23.90 ~ $36.50）与非医疗级（$21.90 ~ $33.50）两档，
 *   产品总区间 = $21.90 ~ $36.50。
 *
 * 完整阶梯、毛利口径、成本与 10% 底价不在本仓库内，见 docs/pricing-published-ranges.md
 * 与 docs/rulings-2026-12-25.md。数据放在 JSON 里，守卫脚本不依赖 TypeScript 运行时。
 */
import data from '../data/product-pricing.json';

export interface PublishedPriceRange {
  /** 5,000 台及以上那一档的单价 */
  min: number;
  /** 1–499 台那一档的单价 */
  max: number;
}

const RANGES = data.ranges as Record<string, PublishedPriceRange>;

/** 没有 BOM 阶梯、因此不公开区间的两款（2026-12-25 裁定 P9-c）。 */
export const NO_PUBLISHED_PRICE = new Set<string>(data.exempt);

/** 页面显示用：$21.90 ~ $36.50 */
export function formatPriceRange(range: PublishedPriceRange): string {
  return '$' + range.min.toFixed(2) + ' ~ $' + range.max.toFixed(2);
}

/** 没有区间的机型返回 undefined，页面不显示价格块。 */
export function getPublishedPriceRangeText(slug: string): string | undefined {
  const range = RANGES[slug];
  return range ? formatPriceRange(range) : undefined;
}
