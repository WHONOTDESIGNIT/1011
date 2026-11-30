import { t } from './i18n';

export interface ResultImage {
  src: string;
  srcSet: string;
  alt: string;
}

export interface ResultItem {
  id: string;
  label: string;
  view?: string;
  ariaLabel: string;
  before: ResultImage;
  after: ResultImage;
  width: number;
  height: number;
  initialPosition: number;
}

export interface ResultsContent {
  eyebrow: string;
  heading: string;
  lede: string;
  note: string;
  beforeLabel: string;
  afterLabel: string;
  items: ResultItem[];
}

export function getResultsContent(locale: string): ResultsContent {
  return {
    eyebrow: t(locale, 'homepage.results.eyebrow'),
    heading: t(locale, 'homepage.results.heading'),
    lede: t(locale, 'homepage.results.lede'),
    note: t(locale, 'homepage.results.note'),
    beforeLabel: t(locale, 'homepage.results.before'),
    afterLabel: t(locale, 'homepage.results.after'),
    items: [
      {
        id: 'lower-leg',
        label: t(locale, 'homepage.results.lowerLeg'),
        ariaLabel: t(locale, 'homepage.results.ariaLowerLeg'),
        before: {
          src: '/images/results/leg-before-1200.webp',
          srcSet: '/images/results/leg-before-600.webp 600w, /images/results/leg-before-1200.webp 1200w',
          alt: t(locale, 'homepage.results.altLowerLegBefore'),
        },
        after: {
          src: '/images/results/leg-after-1200.webp',
          srcSet: '/images/results/leg-after-600.webp 600w, /images/results/leg-after-1200.webp 1200w',
          alt: t(locale, 'homepage.results.altLowerLegAfter'),
        },
        width: 1200,
        height: 800,
        initialPosition: 50,
      },
      {
        id: 'bikini',
        label: t(locale, 'homepage.results.bikini'),
        ariaLabel: t(locale, 'homepage.results.ariaBikini'),
        before: {
          src: '/images/results/bikini-before-1200.webp',
          srcSet: '/images/results/bikini-before-600.webp 600w, /images/results/bikini-before-1200.webp 1200w',
          alt: t(locale, 'homepage.results.altBikiniBefore'),
        },
        after: {
          src: '/images/results/bikini-after-1200.webp',
          srcSet: '/images/results/bikini-after-600.webp 600w, /images/results/bikini-after-1200.webp 1200w',
          alt: t(locale, 'homepage.results.altBikiniAfter'),
        },
        width: 1200,
        height: 800,
        initialPosition: 50,
      },
      {
        id: 'underarm',
        label: t(locale, 'homepage.results.underarm'),
        view: t(locale, 'homepage.results.widerView'),
        ariaLabel: t(locale, 'homepage.results.ariaUnderarm'),
        before: {
          src: '/images/results/underarm-before-1200.webp',
          srcSet: '/images/results/underarm-before-600.webp 600w, /images/results/underarm-before-1200.webp 1200w',
          alt: t(locale, 'homepage.results.altUnderarmBefore'),
        },
        after: {
          src: '/images/results/underarm-after-1200.webp',
          srcSet: '/images/results/underarm-after-600.webp 600w, /images/results/underarm-after-1200.webp 1200w',
          alt: t(locale, 'homepage.results.altUnderarmAfter'),
        },
        width: 1200,
        height: 800,
        initialPosition: 50,
      },
    ],
  };
}
