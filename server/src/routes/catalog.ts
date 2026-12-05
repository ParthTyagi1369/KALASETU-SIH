/**
 * Reference data and the bootstrap payload.
 *
 * The frontend renders many pages from lookup tables (artisan by id, reviews for
 * a product, category chips). Rather than a request per page, `/bootstrap`
 * returns the whole reference set in one call and the client keeps it in memory.
 */
import { Router } from 'express';
import { all, get } from '../db/client.ts';
import {
  toArtisan, toCategory, toCollectionPoint, toLanguage, toMarketSignal,
  toProduct, toReview, toScheme, toOrder, toEnquiry,
} from '../lib/rows.ts';
import { wrap, notFound, param } from '../lib/http.ts';

import { artisanStats, priceInsightFor } from '../services/insights.ts';
import { pipelineStatus } from '../ai/pipeline.ts';

export const catalogRouter = Router();

const languages = () => all('SELECT * FROM languages ORDER BY sort').map(toLanguage);
const categories = () => all('SELECT * FROM categories ORDER BY sort').map(toCategory);
const artisans = () => all('SELECT * FROM artisans ORDER BY id').map(toArtisan);
const products = () =>
  all(`SELECT * FROM products WHERE published = 1 ORDER BY createdAt DESC, id`).map(toProduct);
const reviews = () => all('SELECT * FROM reviews ORDER BY createdAt DESC').map(toReview);
const schemes = () => all('SELECT * FROM schemes ORDER BY sort').map(toScheme);
const marketSignals = () => all('SELECT * FROM market_signals ORDER BY sort').map(toMarketSignal);
const collectionPoints = () =>
  all('SELECT * FROM collection_points ORDER BY sort').map(toCollectionPoint);

catalogRouter.get('/languages', wrap((_req, res) => res.json(languages())));
catalogRouter.get('/categories', wrap((_req, res) => res.json(categories())));
catalogRouter.get('/collection-points', wrap((_req, res) => res.json(collectionPoints())));

catalogRouter.get('/artisans', wrap((_req, res) => res.json(artisans())));

catalogRouter.get('/artisans/:id', wrap((req, res) => {
  const row = get('SELECT * FROM artisans WHERE id = ?', param(req, 'id'));
  if (!row) throw notFound('No such artisan');
  const artisan = toArtisan(row);
  res.json({
    artisan,
    products: all(
      'SELECT * FROM products WHERE artisanId = ? AND published = 1 ORDER BY createdAt DESC',
      artisan.id,
    ).map(toProduct),
    stats: artisanStats(artisan.id),
  });
}));

/**
 * Everything the client needs to render any page, in one round trip. Order and
 * enquiry lists are scoped to the caller when a token is present.
 */
catalogRouter.get('/bootstrap', wrap((req, res) => {
  const user = req.user;

  const orders = !user
    ? []
    : user.role === 'artisan' && user.artisanId
      ? all('SELECT * FROM orders WHERE artisanId = ? ORDER BY createdAt DESC', user.artisanId)
      : all('SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC', user.id);

  const enquiries = !user
    ? []
    : user.role === 'artisan' && user.artisanId
      ? all('SELECT * FROM enquiries WHERE artisanId = ? ORDER BY createdAt DESC', user.artisanId)
      : all('SELECT * FROM enquiries WHERE userId = ? ORDER BY createdAt DESC', user.id);

  const wishlist = user
    ? all<{ productId: string }>(
        'SELECT productId FROM wishlist WHERE userId = ? ORDER BY createdAt DESC', user.id,
      ).map((r) => r.productId)
    : [];

  res.json({
    languages: languages(),
    categories: categories(),
    artisans: artisans(),
    products: products(),
    reviews: reviews(),
    schemes: schemes(),
    marketSignals: marketSignals(),
    collectionPoints: collectionPoints(),
    orders: orders.map(toOrder),
    enquiries: enquiries.map(toEnquiry),
    wishlist,
    stats: user?.artisanId ? artisanStats(user.artisanId) : null,
    priceInsight: priceInsightFor(user?.artisanId ?? null),
    pipeline: pipelineStatus(),
  });
}));
