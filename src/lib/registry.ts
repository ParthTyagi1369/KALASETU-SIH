/**
 * Server-backed reference data, exposed with the same shape the pages used when
 * it was hardcoded.
 *
 * Pages read lookup tables synchronously (`artisanById(p.artisanId)` inside JSX),
 * so the store fills this registry from `/api/bootstrap` before the app renders
 * and every collection below is mutated **in place** — the array and object
 * identities never change, which is what lets a plain import keep working.
 *
 * The values seeded here come from `data/mock` and are what you see if the
 * server cannot be reached, so the demo still renders offline.
 */
import {
  LANGUAGES as MOCK_LANGUAGES,
  CATEGORIES as MOCK_CATEGORIES,
  ARTISANS as MOCK_ARTISANS,
  PRODUCTS as MOCK_PRODUCTS,
  SCHEMES as MOCK_SCHEMES,
  MARKET_SIGNALS as MOCK_MARKET_SIGNALS,
  REVIEWS as MOCK_REVIEWS,
  COLLECTION_POINTS as MOCK_COLLECTION_POINTS,
  PRICE_INSIGHT as MOCK_PRICE_INSIGHT,
  ARTISAN_STATS as MOCK_ARTISAN_STATS,
  VOICE_SCRIPT as MOCK_VOICE_SCRIPT,
} from '../data/mock';
import type { Artisan, Product, Scheme, MarketSignal, Review } from '../data/types';
import type {
  Bootstrap, Language, Category, CollectionPoint, PriceInsight, ArtisanStats, PipelineStage,
} from './api';

/* ── Collections (stable identities, mutated in place) ────────────────────── */

export const LANGUAGES: Language[] = [...MOCK_LANGUAGES];
export const CATEGORIES: Category[] = [...MOCK_CATEGORIES];
export const ARTISANS: Artisan[] = [...MOCK_ARTISANS];
export const PRODUCTS: Product[] = [...MOCK_PRODUCTS];
export const SCHEMES: Scheme[] = [...MOCK_SCHEMES];
export const MARKET_SIGNALS: MarketSignal[] = [...MOCK_MARKET_SIGNALS];
export const REVIEWS: Review[] = [...MOCK_REVIEWS];
export const COLLECTION_POINTS: CollectionPoint[] = MOCK_COLLECTION_POINTS.map((c, i) => ({
  id: `cp${i + 1}`,
  state: '',
  ...c,
}));

export const PRICE_INSIGHT: PriceInsight = { ...MOCK_PRICE_INSIGHT };
export const ARTISAN_STATS: ArtisanStats = { ...MOCK_ARTISAN_STATS };

/** The signed-in artisan. Mutated in place on sign-in. */
export const ME: Artisan = { ...MOCK_ARTISANS[0] };

/** The pipeline the Voice Studio renders. Replaced by the server's own list. */
export const PIPELINE: { stages: PipelineStage[] } = {
  stages: [
    { key: 'stt', label: 'Speech-to-Text', sub: 'Converting audio to text in your own script', provider: 'scripted', plannedProvider: 'Bhashini' },
    { key: 'translate', label: 'Language detection & translation', sub: 'Your language → English', provider: 'scripted', plannedProvider: 'Bhashini' },
    { key: 'extract', label: 'Attribute extraction', sub: 'Pulling product details out of free speech', provider: 'scripted', plannedProvider: 'LLM' },
    { key: 'generate', label: 'Content generation', sub: 'Description, tags and social posts', provider: 'scripted', plannedProvider: 'LLM' },
  ],
};

/** Retained so the Voice Studio has something to show before the API answers. */
export const VOICE_SCRIPT = MOCK_VOICE_SCRIPT;

/* ── Accessors ────────────────────────────────────────────────────────────── */

const replace = <T>(target: T[], next: T[] | undefined) => {
  if (!next) return;
  target.length = 0;
  target.push(...next);
};

const merge = <T extends object>(target: T, next: T | null | undefined) => {
  if (!next) return;
  Object.assign(target, next);
};

/**
 * A missing artisan used to be impossible (the array was a constant). Against a
 * live database it is, so this returns a clearly-labelled placeholder rather
 * than throwing inside a render.
 */
const UNKNOWN_ARTISAN: Artisan = {
  id: 'unknown', name: 'Unlisted artisan', nameLocal: '', craft: 'Handicraft',
  village: '—', state: '—', since: new Date().getFullYear(), generations: 1,
  trustScore: 0, verified: false, rating: 0, reviews: 0, languages: [],
  story: '', cluster: '—', motif: 'pottery',
};

export const artisanById = (id: string): Artisan =>
  ARTISANS.find((a) => a.id === id) ?? (id === ME.id ? ME : UNKNOWN_ARTISAN);

export const productById = (id: string): Product | undefined =>
  PRODUCTS.find((p) => p.id === id);

export const productsByArtisan = (id: string) => PRODUCTS.filter((p) => p.artisanId === id);

export const reviewsFor = (productId: string) =>
  REVIEWS.filter((r) => r.productId === productId);

export const categoryLabel = (id: string) =>
  CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const languageLabel = (code: string) =>
  LANGUAGES.find((l) => l.code === code)?.native ?? 'हिन्दी';

/* ── Population ───────────────────────────────────────────────────────────── */

/** Called by the store once `/api/bootstrap` resolves. */
export function hydrate(data: Bootstrap) {
  replace(LANGUAGES, data.languages);
  replace(CATEGORIES, data.categories);
  replace(ARTISANS, data.artisans);
  replace(PRODUCTS, data.products);
  replace(SCHEMES, data.schemes);
  replace(MARKET_SIGNALS, data.marketSignals);
  replace(REVIEWS, data.reviews);
  replace(COLLECTION_POINTS, data.collectionPoints);
  merge(PRICE_INSIGHT, data.priceInsight);
  merge(ARTISAN_STATS, data.stats);
  merge(PIPELINE, data.pipeline);
}

/** Keeps `ME` and the artisan list in step after sign-in or a trust-score change. */
export function setMe(artisan: Artisan | null) {
  if (!artisan) return;
  merge(ME, artisan);
  const i = ARTISANS.findIndex((a) => a.id === artisan.id);
  if (i >= 0) ARTISANS[i] = { ...ARTISANS[i], ...artisan };
  else ARTISANS.push(artisan);
}

/** Mirrors the store's product list into the registry for the sync accessors. */
export function setProducts(products: Product[]) {
  replace(PRODUCTS, products);
}

export function setReviews(reviews: Review[]) {
  replace(REVIEWS, reviews);
}

export function setSchemes(schemes: Scheme[]) {
  replace(SCHEMES, schemes);
}

export function upsertArtisan(artisan: Artisan | null) {
  if (!artisan) return;
  const i = ARTISANS.findIndex((a) => a.id === artisan.id);
  if (i >= 0) ARTISANS[i] = artisan;
  else ARTISANS.push(artisan);
  if (artisan.id === ME.id) merge(ME, artisan);
}
