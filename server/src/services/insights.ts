/**
 * Derived analytics — dashboard stats and price guidance.
 *
 * These are computed from the rows actually in the database (a product published
 * during a demo immediately moves the numbers) rather than read from a table of
 * fixed figures. The 12-point series are bucketed from `product_events`, with the
 * seeded baseline counters spread across the window so a fresh database still
 * draws a sensible sparkline.
 */
import { all, get } from '../db/client.ts';
import type { ArtisanStats, PriceInsight } from '../domain/types.ts';

const BUCKETS = 12;

/** Growth curve used to spread a baseline total across the 12 buckets. */
const CURVE = [0.045, 0.05, 0.055, 0.065, 0.07, 0.075, 0.085, 0.09, 0.095, 0.115, 0.125, 0.13];

const spread = (total: number) =>
  CURVE.map((weight) => Math.max(0, Math.round(total * weight)));

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Percent change between the first and second half of a series. */
const delta = (series: number[]) => {
  const half = Math.floor(series.length / 2);
  const first = series.slice(0, half).reduce((a, b) => a + b, 0);
  const second = series.slice(half).reduce((a, b) => a + b, 0);
  if (first === 0) return second > 0 ? 100 : 0;
  return Math.round(((second - first) / first) * 100);
};

/**
 * Events recorded in the last 30 days, bucketed into 12 windows of 2.5 days.
 * Returns all zeros for a fresh database, which the caller blends with the
 * seeded baseline.
 */
const eventSeries = (artisanId: string, kind: string): number[] => {
  const rows = all<{ at: string }>(
    `SELECT e.at FROM product_events e
     JOIN products p ON p.id = e.productId
     WHERE p.artisanId = ? AND e.kind = ? AND e.at >= datetime('now', '-30 days')`,
    artisanId, kind,
  );

  const buckets = new Array<number>(BUCKETS).fill(0);
  const windowMs = 30 * 24 * 3600_000;
  const now = Date.now();

  for (const row of rows) {
    const ts = Date.parse(row.at);
    if (!Number.isFinite(ts)) continue;
    const age = now - ts;
    const idx = Math.min(BUCKETS - 1, Math.max(0, BUCKETS - 1 - Math.floor((age / windowMs) * BUCKETS)));
    buckets[idx] += 1;
  }
  return buckets;
};

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const merge = (live: number[], baseline: number[]) =>
  live.map((v, i) => v + (baseline[i] ?? 0));

export function artisanStats(artisanId: string): ArtisanStats {
  // Baseline counters carried on the products themselves (lifetime totals).
  const totals = get<{ views: number; likes: number; enquiries: number; n: number }>(
    `SELECT COALESCE(SUM(views),0) AS views, COALESCE(SUM(likes),0) AS likes,
            COALESCE(SUM(enquiries),0) AS enquiries, COUNT(*) AS n
     FROM products WHERE artisanId = ?`,
    artisanId,
  ) ?? { views: 0, likes: 0, enquiries: 0, n: 0 };

  const orderRows = all<{ total: number; createdAt: string }>(
    `SELECT total, createdAt FROM orders WHERE artisanId = ?`, artisanId,
  );
  const enquiryCount = num(
    get<{ n: number }>('SELECT COUNT(*) AS n FROM enquiries WHERE artisanId = ?', artisanId)?.n,
  );

  // Views: real events plus the seeded lifetime count, treated as the 30-day base.
  const viewsSeries = merge(eventSeries(artisanId, 'view'), spread(num(totals.views)));
  const enquiriesSeries = merge(
    eventSeries(artisanId, 'enquiry'),
    spread(Math.max(enquiryCount, num(totals.enquiries))),
  );

  // Orders and earnings are bucketed from the order rows themselves.
  const orderSeries = new Array<number>(BUCKETS).fill(0);
  const earningsSeries = new Array<number>(BUCKETS).fill(0);
  orderRows.forEach((o, i) => {
    // Seeded orders carry display dates ("14 Aug 2026"); when a row has no
    // parseable timestamp it is distributed across the window instead of dropped.
    const ts = Date.parse(o.createdAt);
    const idx = Number.isFinite(ts)
      ? Math.min(BUCKETS - 1, Math.max(0, BUCKETS - 1 - Math.floor(
          ((Date.now() - ts) / (30 * 24 * 3600_000)) * BUCKETS)))
      : Math.floor((i / Math.max(1, orderRows.length)) * BUCKETS);
    orderSeries[idx] += 1;
    earningsSeries[idx] += Math.round(num(o.total) / 1000);
  });

  const earnings30d = orderRows.reduce((acc, o) => acc + num(o.total), 0);

  return {
    views30d: sum(viewsSeries),
    viewsDelta: delta(viewsSeries),
    enquiries30d: Math.max(enquiryCount, sum(enquiriesSeries)),
    enquiriesDelta: delta(enquiriesSeries),
    orders30d: orderRows.length,
    ordersDelta: delta(orderSeries),
    earnings30d: earnings30d,
    earningsDelta: delta(earningsSeries),
    earningsSeries: earningsSeries.some((v) => v > 0) ? earningsSeries : spread(earnings30d / 1000),
    viewsSeries,
  };
}

/** Cluster median margin, used as the benchmark in price guidance. */
const CLUSTER_MEDIAN_MARGIN = 38;

/**
 * Price guidance for one product, or for the artisan's flagship product when no
 * product id is given. Comparables are the published products in the same
 * category by other artisans.
 */
export function priceInsightFor(
  artisanId: string | null,
  productId?: string,
): PriceInsight {
  const product = productId
    ? get<{ id: string; price: number; category: string; artisanId: string; leadTimeDays: number }>(
        'SELECT id, price, category, artisanId, leadTimeDays FROM products WHERE id = ?', productId)
    : artisanId
      ? get<{ id: string; price: number; category: string; artisanId: string; leadTimeDays: number }>(
          `SELECT id, price, category, artisanId, leadTimeDays FROM products
           WHERE artisanId = ? ORDER BY views DESC LIMIT 1`, artisanId)
      : undefined;

  const price = num(product?.price) || 799;
  const category = product?.category ?? 'bamboo';

  const comparables = all<{ price: number }>(
    `SELECT price FROM products
     WHERE category = ? AND published = 1 AND id != COALESCE(?, '')
     ORDER BY price`,
    category, product?.id ?? null,
  ).map((r) => num(r.price)).filter((n) => n > 0);

  const pool = comparables.length >= 2 ? comparables : [price];
  const marketLow = Math.round(Math.min(...pool, price) * 0.8);
  const marketHigh = Math.round(Math.max(...pool, price) * 1.2);
  const marketAvg = Math.round(pool.reduce((a, b) => a + b, 0) / pool.length);

  // Cost model: materials and logistics scale with price, labour with lead time.
  const materialCost = Math.round(price * 0.26);
  const labourCost = Math.round(price * 0.4);
  const logisticsCost = Math.round(price * 0.12);
  const costBase = materialCost + labourCost + logisticsCost;

  // The price that restores the cluster median margin, capped at the market average.
  const marginTarget = Math.round(costBase / (1 - CLUSTER_MEDIAN_MARGIN / 100));
  const suggested = Math.max(price, Math.min(marginTarget, Math.round(marketAvg * 1.05)));

  const step = (suggested - marketLow) / (BUCKETS - 1);
  const history = Array.from({ length: BUCKETS }, (_, i) =>
    Math.round(marketLow + step * i));

  const margin = Math.round(((price - costBase) / Math.max(1, price)) * 100);

  return {
    yourPrice: price,
    suggested,
    marketLow,
    marketHigh,
    marketAvg,
    materialCost,
    labourCost,
    logisticsCost,
    reason:
      `Comparable ${category} pieces sell between ₹${marketLow.toLocaleString('en-IN')} and ` +
      `₹${marketHigh.toLocaleString('en-IN')}. Your cost base is ` +
      `₹${costBase.toLocaleString('en-IN')}, so ₹${price.toLocaleString('en-IN')} leaves a ` +
      `${margin}% margin — ${margin >= CLUSTER_MEDIAN_MARGIN ? 'at or above' : 'below'} the ` +
      `${CLUSTER_MEDIAN_MARGIN}% cluster median. Pricing at ` +
      `₹${suggested.toLocaleString('en-IN')} keeps you near the market average while ` +
      `restoring margin.`,
    history,
  };
}

export const clusterMedianMargin = CLUSTER_MEDIAN_MARGIN;
