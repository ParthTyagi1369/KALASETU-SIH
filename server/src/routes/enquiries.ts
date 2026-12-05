import { Router } from 'express';
import { z } from 'zod';
import { all, get, run, tx, nowIso } from '../db/client.ts';
import { toEnquiry, toProduct } from '../lib/rows.ts';
import { wrap, parse, notFound, forbidden, id, param } from '../lib/http.ts';
import { requireAuth } from '../lib/auth.ts';
import { priceOrder } from '../services/orders.ts';

export const enquiriesRouter = Router();


const enquiryRow = (eid: string) => get('SELECT * FROM enquiries WHERE id = ?', eid);

const requireEnquiry = (eid: string) => {
  const row = enquiryRow(eid);
  if (!row) throw notFound('No such enquiry');
  return row;
};

/** Enquiries the caller can see: received as an artisan, or sent as a buyer. */
enquiriesRouter.get('/', requireAuth, wrap((req, res) => {
  const user = req.user!;
  const rows = user.role === 'artisan' && user.artisanId
    ? all('SELECT * FROM enquiries WHERE artisanId = ? ORDER BY createdAt DESC', user.artisanId)
    : all('SELECT * FROM enquiries WHERE userId = ? ORDER BY createdAt DESC', user.id);
  res.json({ enquiries: rows.map(toEnquiry) });
}));

/**
 * File an enquiry. A buyer requesting a quote does not commit to an order, so
 * this is separate from POST /api/orders.
 */
enquiriesRouter.post('/', requireAuth, wrap((req, res) => {
  const body = parse(
    z.object({
      productId: z.string().trim().min(1).max(60),
      qty: z.number().int().positive().max(100_000),
      message: z.string().trim().max(1000).default(''),
      buyerType: z.enum(['B2B', 'Retail']).default('Retail'),
      budget: z.number().int().nonnegative().max(1_000_000_000).optional(),
      company: z.string().trim().max(120).optional(),
      city: z.string().trim().max(80).optional(),
    }),
    req.body,
  );

  const productRow = get('SELECT * FROM products WHERE id = ?', body.productId);
  if (!productRow) throw notFound('No such product');
  const product = toProduct(productRow);

  const user = get<{ name: string; city: string | null; company: string | null }>(
    'SELECT name, city, company FROM users WHERE id = ?', req.user!.id,
  );

  const pricing = priceOrder(
    product, body.qty, body.buyerType === 'B2B' ? 'Bulk B2B' : 'Retail',
  );

  const eid = id('e-');
  tx(() => {
    run(
      `INSERT INTO enquiries (id, buyer, buyerType, company, city, productId, artisanId, userId,
         qty, budget, message, status, quote, createdAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,'new',NULL,?)`,
      eid, user?.name ?? 'Buyer', body.buyerType,
      body.company ?? user?.company ?? null,
      body.city ?? user?.city ?? '', product.id, product.artisanId, req.user!.id,
      body.qty, body.budget ?? pricing.total, body.message, nowIso(),
    );
    run('UPDATE products SET enquiries = enquiries + 1 WHERE id = ?', product.id);
    run('INSERT INTO product_events (productId, kind, at) VALUES (?,?,?)',
      product.id, 'enquiry', nowIso());
  });

  res.status(201).json({ enquiry: toEnquiry(enquiryRow(eid)!) });
}));

/**
 * Reply with a quote, or accept/decline. Artisan-only — this is the other half
 * of the artisan Orders screen.
 */
enquiriesRouter.patch('/:id', requireAuth, wrap((req, res) => {
  const row = requireEnquiry(param(req, 'id'));
  const user = req.user!;

  if (!user.artisanId || row.artisanId !== user.artisanId) {
    throw forbidden('Only the artisan who received this enquiry can answer it');
  }

  const body = parse(
    z.object({
      status: z.enum(['new', 'quoted', 'accepted', 'declined']).optional(),
      quote: z.string().trim().max(2000).optional(),
    }),
    req.body,
  );

  // Sending quote text implies the enquiry has been quoted.
  const status = body.status ?? (body.quote ? 'quoted' : String(row.status));

  run(
    'UPDATE enquiries SET status = ?, quote = COALESCE(?, quote) WHERE id = ?',
    status, body.quote ?? null, param(req, 'id'),
  );

  res.json({ enquiry: toEnquiry(enquiryRow(param(req, 'id'))!) });
}));
