/**
 * Market intelligence: which selling channels fit a product, and what it should
 * cost. Channel fit is scored against the product's own price band and the
 * artisan's readiness rather than being a fixed list order.
 */
import { Router } from 'express';
import { z } from 'zod';
import { all, get } from '../db/client.ts';
import { toMarketSignal, toProduct, toArtisan } from '../lib/rows.ts';
import { wrap, parse, notFound } from '../lib/http.ts';

import { priceInsightFor, clusterMedianMargin } from '../services/insights.ts';
import { priceReason } from '../ai/pipeline.ts';

export const marketsRouter = Router();


marketsRouter.get('/signals', wrap((req, res) => {
  const { productId } = parse(
    z.object({ productId: z.string().trim().max(60).optional() }), req.query,
  );

  const signals = all('SELECT * FROM market_signals ORDER BY sort').map(toMarketSignal);

  const productRow = productId
    ? get('SELECT * FROM products WHERE id = ?', productId)
    : req.user?.artisanId
      ? get('SELECT * FROM products WHERE artisanId = ? ORDER BY views DESC LIMIT 1',
          req.user.artisanId)
      : undefined;

  if (!productRow) return res.json({ signals });

  const product = toProduct(productRow);
  const artisanRow = get('SELECT * FROM artisans WHERE id = ?', product.artisanId);
  const artisan = artisanRow ? toArtisan(artisanRow) : null;

  // A channel fits better when its average price sits at or above the product's
  // price (headroom rather than a discount) and the artisan is ready for it.
  const scored = signals
    .map((s) => {
      const headroom = s.avgPrice > 0 ? s.avgPrice / Math.max(1, product.price) : 1;
      let fit = s.fitScore;
      fit += headroom >= 1.15 ? 8 : headroom >= 0.95 ? 3 : -8;
      if (s.kind === 'export' && (!artisan?.verified || (artisan?.trustScore ?? 0) < 80)) fit -= 12;
      if (s.kind === 'institutional' && product.stock < product.bulkMinQty) fit -= 8;
      if (s.demand === 'Peak' || s.demand === 'Rising') fit += 4;
      return { ...s, fitScore: Math.max(20, Math.min(99, Math.round(fit))) };
    })
    .sort((a, b) => b.fitScore - a.fitScore);

  res.json({ signals: scored, product });
}));

/** Computed price guidance for one product, with its explanatory sentence. */
marketsRouter.get('/price-insight', wrap((req, res) => {
  const { productId } = parse(
    z.object({ productId: z.string().trim().max(60).optional() }), req.query,
  );

  const insight = priceInsightFor(req.user?.artisanId ?? null, productId);

  const productRow = productId
    ? get('SELECT * FROM products WHERE id = ?', productId)
    : undefined;
  if (productId && !productRow) throw notFound('No such product');

  const costBase = insight.materialCost + insight.labourCost + insight.logisticsCost;

  const { text, source } = priceReason({
    price: insight.yourPrice,
    marketLow: insight.marketLow,
    marketHigh: insight.marketHigh,
    costBase,
    suggested: insight.suggested,
    clusterMedianMargin,
  });

  res.json({ ...insight, reason: text, reasonSource: source, costBase, clusterMedianMargin });
}));
