import { Router } from 'express';
import { z } from 'zod';
import { all, get, run, tx, toJson, nowIso } from '../db/client.ts';
import { toOrder, toProduct, toArtisan, toReview } from '../lib/rows.ts';
import { wrap, parse, notFound, forbidden, badRequest, orderId, id, param } from '../lib/http.ts';
import { requireAuth } from '../lib/auth.ts';
import {
  advanceStage, buildTimeline, courierFor, draftOrderRow, priceOrder, stageIndex, STAGES,
} from '../services/orders.ts';

export const ordersRouter = Router();


const orderRow = (oid: string) => get('SELECT * FROM orders WHERE id = ?', oid);

const requireOrder = (oid: string) => {
  const row = orderRow(oid);
  if (!row) throw notFound('No such order');
  return row;
};

/** A caller may read an order if they placed it or if they are the artisan. */
const assertVisible = (
  row: Record<string, unknown>,
  user: { id: string; role: string; artisanId: string | null } | undefined,
) => {
  if (!user) throw forbidden('Sign in to view this order');
  const ownsAsBuyer = row.userId === user.id;
  const ownsAsArtisan = user.artisanId != null && row.artisanId === user.artisanId;
  if (!ownsAsBuyer && !ownsAsArtisan) throw forbidden('This order belongs to someone else');
};

/* ── Read ─────────────────────────────────────────────────────────────────── */

/** Orders for the caller: their purchases, or their sales if they are an artisan. */
ordersRouter.get('/', requireAuth, wrap((req, res) => {
  const user = req.user!;
  const rows = user.role === 'artisan' && user.artisanId
    ? all('SELECT * FROM orders WHERE artisanId = ? ORDER BY createdAt DESC', user.artisanId)
    : all('SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC', user.id);
  res.json({ orders: rows.map(toOrder) });
}));

ordersRouter.get('/:id', wrap((req, res) => {
  const row = requireOrder(param(req, 'id'));
  assertVisible(row, req.user);

  const order = toOrder(row);
  const productRow = get('SELECT * FROM products WHERE id = ?', order.productId);
  const product = productRow ? toProduct(productRow) : null;
  const artisanRow = product
    ? get('SELECT * FROM artisans WHERE id = ?', product.artisanId)
    : undefined;

  res.json({
    order,
    product,
    artisan: artisanRow ? toArtisan(artisanRow) : null,
    review: get('SELECT * FROM reviews WHERE orderId = ?', order.id)
      ? toReview(get('SELECT * FROM reviews WHERE orderId = ?', order.id)!)
      : null,
  });
}));

/* ── Place ────────────────────────────────────────────────────────────────── */

/**
 * Place an order. Quantity and channel decide bulk pricing, and the total is
 * recomputed here — the client's figure is never trusted.
 */
ordersRouter.post('/', requireAuth, wrap((req, res) => {
  const body = parse(
    z.object({
      productId: z.string().trim().min(1).max(60),
      qty: z.number().int().positive().max(100_000),
      channel: z.enum(['Retail', 'Bulk B2B']).default('Retail'),
      buyer: z.string().trim().min(2).max(120).optional(),
      buyerCity: z.string().trim().max(80).optional(),
      message: z.string().trim().max(1000).optional(),
      enquiryId: z.string().trim().max(60).optional(),
    }),
    req.body,
  );

  const productRow = get('SELECT * FROM products WHERE id = ?', body.productId);
  if (!productRow) throw notFound('No such product');
  const product = toProduct(productRow);

  const artisanRow = get('SELECT * FROM artisans WHERE id = ?', product.artisanId);
  if (!artisanRow) throw notFound('This product has no artisan on record');
  const artisan = toArtisan(artisanRow);

  const user = get<{ name: string; city: string | null; company: string | null }>(
    'SELECT name, city, company FROM users WHERE id = ?', req.user!.id,
  );

  const pricing = priceOrder(product, body.qty, body.channel);

  // Larger orders take proportionally longer, matching the enquiry-screen estimate.
  const leadTimeDays = product.leadTimeDays
    + (body.qty > 100 ? 12 : body.qty > 40 ? 6 : 0);

  const draft = draftOrderRow({
    productId: product.id,
    artisanId: product.artisanId,
    userId: req.user!.id,
    qty: body.qty,
    total: pricing.total,
    buyer: body.buyer
      ?? (body.channel === 'Bulk B2B' ? user?.company ?? user?.name : user?.name)
      ?? 'Buyer',
    buyerCity: body.buyerCity ?? user?.city ?? '',
    channel: body.channel,
    hub: `${artisan.state} State Craft Hub`,
    leadTimeDays,
  });

  const oid = orderId();

  tx(() => {
    run(
      `INSERT INTO orders (id, productId, artisanId, userId, qty, total, buyer, buyerCity,
         placedOn, eta, stage, channel, hub, courier, rated, timeline, createdAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,?,?)`,
      oid, draft.productId, draft.artisanId, draft.userId, draft.qty, draft.total, draft.buyer,
      draft.buyerCity, draft.placedOn, draft.eta, draft.stage, draft.channel, draft.hub,
      draft.courier, toJson(draft.timeline), draft.createdAt,
    );

    // Reserve stock, but never below zero — a cluster can share a large order.
    run('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?', body.qty, product.id);
    run('INSERT INTO product_events (productId, kind, at) VALUES (?,?,?)',
      product.id, 'order', nowIso());

    // A bulk order raised from the enquiry screen also files the enquiry itself,
    // so the artisan sees the buyer's message next to the order.
    if (body.message) {
      run(
        `INSERT INTO enquiries (id, buyer, buyerType, company, city, productId, artisanId, userId,
           qty, budget, message, status, quote, createdAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,NULL,?)`,
        body.enquiryId ?? id('e-'), draft.buyer,
        body.channel === 'Bulk B2B' ? 'B2B' : 'Retail',
        body.channel === 'Bulk B2B' ? user?.company ?? null : null,
        draft.buyerCity, product.id, product.artisanId, req.user!.id, body.qty, pricing.total,
        body.message, 'new', nowIso(),
      );
      run('UPDATE products SET enquiries = enquiries + 1 WHERE id = ?', product.id);
      run('INSERT INTO product_events (productId, kind, at) VALUES (?,?,?)',
        product.id, 'enquiry', nowIso());
    }
  });

  res.status(201).json({
    order: toOrder(orderRow(oid)!),
    pricing,
  });
}));

/** Quote a total without placing anything — drives the live enquiry summary. */
ordersRouter.post('/quote', wrap((req, res) => {
  const body = parse(
    z.object({
      productId: z.string().trim().min(1).max(60),
      qty: z.number().int().positive().max(100_000),
      channel: z.enum(['Retail', 'Bulk B2B']).default('Retail'),
    }),
    req.body,
  );

  const productRow = get('SELECT * FROM products WHERE id = ?', body.productId);
  if (!productRow) throw notFound('No such product');
  const product = toProduct(productRow);

  res.json({
    ...priceOrder(product, body.qty, body.channel),
    leadTimeDays: product.leadTimeDays + (body.qty > 100 ? 12 : body.qty > 40 ? 6 : 0),
    stock: product.stock,
    bulkMinQty: product.bulkMinQty,
  });
}));

/* ── Progress ─────────────────────────────────────────────────────────────── */

/**
 * Move an order to its next stage — or to a named one. Only the artisan
 * fulfilling the order (standing in for the state hub) may advance it.
 */
ordersRouter.post('/:id/advance', requireAuth, wrap((req, res) => {
  const row = requireOrder(param(req, 'id'));
  const order = toOrder(row);
  const user = req.user!;

  if (!user.artisanId || row.artisanId !== user.artisanId) {
    throw forbidden('Only the fulfilling artisan can update an order stage');
  }

  const body = parse(
    z.object({ stage: z.enum(['placed', 'verified', 'packed', 'transit', 'delivered']).optional() }),
    req.body ?? {},
  );

  const next = body.stage ?? advanceStage(order.stage);
  if (stageIndex(next) < stageIndex(order.stage)) {
    throw badRequest('An order cannot move backwards');
  }
  if (next === order.stage) {
    throw badRequest(`This order is already ${STAGES[stageIndex(next)].label.toLowerCase()}`);
  }

  const placedAt = new Date(String(row.createdAt));
  const eta = new Date(placedAt.getTime() + 14 * 24 * 3600_000);

  run(
    'UPDATE orders SET stage = ?, courier = ?, timeline = ? WHERE id = ?',
    next,
    stageIndex(next) >= 2 ? courierFor(order.channel) : order.courier,
    toJson(buildTimeline(next, placedAt, eta)),
    order.id,
  );

  res.json({ order: toOrder(orderRow(order.id)!) });
}));
