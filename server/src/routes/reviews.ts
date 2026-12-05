import { Router } from 'express';
import { z } from 'zod';
import { all, get, run, tx, toJson, nowIso } from '../db/client.ts';
import { toReview, toProduct, toArtisan } from '../lib/rows.ts';
import { wrap, parse, notFound, forbidden, conflict, id } from '../lib/http.ts';
import { requireAuth } from '../lib/auth.ts';

export const reviewsRouter = Router();


reviewsRouter.get('/', wrap((req, res) => {
  const { productId } = parse(
    z.object({ productId: z.string().trim().max(60).optional() }), req.query,
  );
  const rows = productId
    ? all('SELECT * FROM reviews WHERE productId = ? ORDER BY createdAt DESC', productId)
    : all('SELECT * FROM reviews ORDER BY createdAt DESC LIMIT 200');
  res.json({ reviews: rows.map(toReview) });
}));

/**
 * Rate a delivered order.
 *
 * One review per order. Writing it recomputes the product's rating from its
 * reviews and nudges the artisan's trust score — the effect the rating screen
 * promises the buyer ("a five-star rating adds roughly 2 points").
 */
reviewsRouter.post('/', requireAuth, wrap((req, res) => {
  const body = parse(
    z.object({
      orderId: z.string().trim().min(1).max(60),
      stars: z.number().int().min(1).max(5),
      text: z.string().trim().max(2000).default(''),
      tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    }),
    req.body,
  );

  const orderRow = get<Record<string, unknown>>(
    'SELECT * FROM orders WHERE id = ?', body.orderId,
  );
  if (!orderRow) throw notFound('No such order');
  if (orderRow.userId !== req.user!.id) {
    throw forbidden('You can only rate an order you placed');
  }
  if (get('SELECT 1 AS ok FROM reviews WHERE orderId = ?', body.orderId)) {
    throw conflict('This order has already been rated');
  }

  const productId = String(orderRow.productId);
  const productRow = get('SELECT * FROM products WHERE id = ?', productId);
  if (!productRow) throw notFound('The product on this order no longer exists');
  const product = toProduct(productRow);

  const user = get<{ name: string; city: string | null }>(
    'SELECT name, city FROM users WHERE id = ?', req.user!.id,
  );

  const rid = id('r-');

  tx(() => {
    run(
      `INSERT INTO reviews (id, productId, orderId, name, city, stars, at, text, tags, createdAt)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      rid, productId, body.orderId, user?.name ?? String(orderRow.buyer),
      user?.city ?? String(orderRow.buyerCity ?? ''), body.stars, 'just now',
      body.text, toJson(body.tags), nowIso(),
    );

    run('UPDATE orders SET rated = ? WHERE id = ?', body.stars, body.orderId);

    // Recompute the product's rating from every review it now has.
    const agg = get<{ avg: number; n: number }>(
      'SELECT AVG(stars) AS avg, COUNT(*) AS n FROM reviews WHERE productId = ?', productId,
    );
    run(
      'UPDATE products SET rating = ?, reviews = ? WHERE id = ?',
      Math.round(Number(agg?.avg ?? body.stars) * 10) / 10, Number(agg?.n ?? 1), productId,
    );

    // And the artisan's, across all of their products.
    const artisanAgg = get<{ avg: number; n: number }>(
      `SELECT AVG(r.stars) AS avg, COUNT(*) AS n FROM reviews r
       JOIN products p ON p.id = r.productId WHERE p.artisanId = ?`,
      product.artisanId,
    );
    // 5 stars lifts the score, 1–2 stars pull it down; capped at 100.
    const nudge = body.stars >= 5 ? 2 : body.stars === 4 ? 1 : body.stars === 3 ? 0 : -2;
    run(
      `UPDATE artisans SET rating = ?, reviews = ?, trustScore = MAX(0, MIN(100, trustScore + ?))
       WHERE id = ?`,
      Math.round(Number(artisanAgg?.avg ?? body.stars) * 10) / 10,
      Number(artisanAgg?.n ?? 1), nudge, product.artisanId,
    );
  });

  const artisanRow = get('SELECT * FROM artisans WHERE id = ?', product.artisanId);

  res.status(201).json({
    review: toReview(get('SELECT * FROM reviews WHERE id = ?', rid)!),
    product: toProduct(get('SELECT * FROM products WHERE id = ?', productId)!),
    artisan: artisanRow ? toArtisan(artisanRow) : null,
  });
}));
