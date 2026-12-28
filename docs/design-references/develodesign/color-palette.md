# Develo Design — Color Palette Reference

> ⚠️ **这是参考与出处，不是本站规范。**
> iShine 的色彩规范正文是 `docs/COLOR-THEME-SPEC.md`，色值事实源是
> `astro/src/styles/tokens.css`。本文件里的 Develo 变量名**不可**直接用在本站代码里
> —— 本站原语在 `tokens.css` 的 `--color-*`，组件只用 `--ishine-*` 语义层。
> 本文件仅用于追溯本站色板的出处。
>
> Extracted from: https://www.develodesign.co.uk/
> Source: CSS custom properties from `variables.css`

## Brand Colors
| Name | Token | Value |
|------|-------|-------|
| Primary Blue | `--color-brand-primary-blue` | `#563cfa` |
| Primary Blue 100 | `--color-brand-primary-blue-100` | `#c6bff8` |
| Primary Blue 50 | `--color-brand-primary-blue-50` | `#edebfc` |

## Secondary Blues
| Name | Token | Value |
|------|-------|-------|
| Blue 200 | `--color-brand-blue-200` | `#a1ace3` |
| Blue 400 | `--color-brand-blue-400` | `#4a62d3` |
| Blue 800 | `--color-brand-blue-800` | `#1a2175` |
| Bright 50 | `--color-brand-bright-50` | `#e7eaf8` |

## Cream
| Name | Token | Value |
|------|-------|-------|
| Cream 100 | `--color-brand-cream-100` | `#f0e0c3` |
| Cream 50 | `--color-brand-cream-50` | `#f8f2e8` |

## Neutrals
| Name | Token | Value |
|------|-------|-------|
| White | `--color-neutral-white` | `#ffffff` |
| Black | `--color-neutral-black` | `#020303` |
| Grey 50 | `--color-neutral-grey-50` | `#f9fafb` |
| Grey 100 | `--color-neutral-grey-100` | `#f3f4f6` |
| Grey 200 | `--color-neutral-grey-200` | `#e5e7eb` |
| Grey 300 | `--color-neutral-grey-300` | `#d1d5db` |
| Grey 400 | `--color-neutral-grey-400` | `#9ca3af` |
| Grey 500 | `--color-neutral-grey-500` | `#6b7380` |
| Grey 600 | `--color-neutral-grey-600` | `#4b5563` |
| Grey 700 | `--color-neutral-grey-700` | `#374151` |
| Grey 800 | `--color-neutral-grey-800` | `#1f2937` |
| Grey 900 | `--color-neutral-grey-900` | `#111827` |

## Transparent
| Name | Token | Value |
|------|-------|-------|
| Black 10% | `--color-transparent-black-10` | `rgba(2, 3, 3, 0.10)` |
| Black 90% | `--color-transparent-black-90` | `rgba(2, 3, 3, 0.90)` |
| White 10% | `--color-transparent-white-10` | `rgba(255, 255, 255, 0.10)` |
| White 90% | `--color-transparent-white-90` | `rgba(255, 255, 255, 0.90)` |

## Observed Page Colors (from getComputedStyle)
| Value | Usage |
|-------|-------|
| `rgb(0, 0, 0)` | Text elements |
| `rgb(2, 3, 3)` | Neutral black text |
| `rgb(86, 60, 250)` | Primary brand, CTA buttons, links |
| `rgb(255, 255, 255)` | White text on dark, white backgrounds |
| `rgba(255, 255, 255, 0.9)` | Header/nav translucent background |
| `rgba(86, 60, 250, 0.1)` | Translucent primary overlay |
| `rgb(243, 244, 246)` | Light grey section backgrounds |
| `rgba(74, 98, 211, 0.1)` | Translucent blue overlay |
