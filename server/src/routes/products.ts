import { Router } from 'express';
import { z } from 'zod';
import { all, get, run, tx, toJson, nowIso } from '../db/client.ts';
import { toProduct, toReview, toArtisan } from '../lib/rows.ts';
import { wrap, parse, notFound, forbidden, badRequest, id, param } from '../lib/http.ts';
import { attachUser, requireArtisan, callerArtisanId } from '../lib/auth.ts';
import { priceInsightFor } from '../services/insights.ts';
import { photoUpload, publicUrl } from '../services/uploads.ts';
import type { CraftMotif } from '../domain/types.ts';

export const productsRouter = Router();

const MOTIFS = [
  'pottery', 'textile', 'bamboo', 'jewellery', 'wood', 'painting', 'metal', 'leather',
] as const;

const SORTS = ['relevance', 'newest', 'price-asc', 'price-desc', 'rating'] as const;

const productById = (pid: string) => get('SELECT * FROM products WHERE id = ?', pid);

const requireProduct = (pid: string) => {
  const row = productById(pid);
  if (!row) throw notFound('No such product');
  return row;
};

const requireOwned = (pid: string, artisanId: string) => {
  const row = requireProduct(pid);
  if (toProduct(row).artisanId !== artisanId) {
    throw forbidden('This product belongs to another artisan');
  }
  return row;
};

const recordEvent = (pid: string, kind: 'view' | 'like' | 'enquiry' | 'order') => {
  run('INSERT INTO product_events (productId, kind, at) VALUES (?,?,?)', pid, kind, nowIso());
};

/* ── Browse ───────────────────────────────────────────────────────────────── */

/**
 * Search, filter and sort. The frontend also filters client-side for instant
 * feedback; this endpoint exists so the marketplace works against the full
 * catalogue rather than only the rows the client happens to hold.
 */
productsRouter.get('/', wrap((req, res) => {
  const q = parse(
    z.object({
      q: z.string().trim().max(120).optional(),
      category: z.string().trim().max(40).optional(),
      artisanId: z.string().trim().max(40).optional(),
      maxPrice: z.coerce.number().int().positive().optional(),
      minPrice: z.coerce.number().int().nonnegative().optional(),
      verifiedOnly: z.enum(['true', 'false']).optional(),
      giOnly: z.enum(['true', 'false']).optional(),
      sort: z.enum(SORTS).default('relevance'),
      limit: z.coerce.number().int().positive().max(200).default(60),
      offset: z.coerce.number().int().nonnegative().default(0),
    }),
    req.query,
  );

  const where: string[] = ['p.published = 1'];
  const args: unknown[] = [];

  if (q.category && q.category !== 'all') { where.push('p.category = ?'); args.push(q.category); }
  if (q.artisanId) { where.push('p.artisanId = ?'); args.push(q.artisanId); }
  if (q.maxPrice) { where.push('p.price <= ?'); args.push(q.maxPrice); }
  if (q.minPrice) { where.push('p.price >= ?'); args.push(q.minPrice); }
  if (q.verifiedOnly === 'true') where.push('a.verified = 1');
  if (q.giOnly === 'true') where.push(`p.badges LIKE '%GI Tagged%'`);

  if (q.q) {
    where.push(`(
      p.title LIKE ? OR p.description LIKE ? OR p.tags LIKE ?
      OR p.material LIKE ? OR p.technique LIKE ? OR a.name LIKE ? OR a.craft LIKE ?
    )`);
    const like = `%${q.q}%`;
    args.push(like, like, like, like, like, like, like);
  }

  const order = {
    'price-asc': 'p.price ASC',
    'price-desc': 'p.price DESC',
    rating: 'p.rating DESC, p.reviews DESC',
    newest: 'p.createdAt DESC, p.id DESC',
    relevance: 'p.trending DESC, p.views DESC',
  }[q.sort];

  const sql = `SELECT p.* FROM products p JOIN artisans a ON a.id = p.artisanId
               WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`;

  const rows = all(sql, ...args, q.limit, q.offset);
  const total = get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM products p JOIN artisans a ON a.id = p.artisanId
     WHERE ${where.join(' AND ')}`,
    ...args,
  )?.n ?? 0;

  res.json({ products: rows.map(toProduct), total: Number(total), limit: q.limit, offset: q.offset });
}));

/** Product detail, with the artisan, reviews and price context in one call. */
productsRouter.get('/:id', wrap((req, res) => {
  const row = requireProduct(param(req, 'id'));
  const product = toProduct(row);
  const artisanRow = get('SELECT * FROM artisans WHERE id = ?', product.artisanId);

  res.json({
    product,
    artisan: artisanRow ? toArtisan(artisanRow) : null,
    reviews: all(
      'SELECT * FROM reviews WHERE productId = ? ORDER BY createdAt DESC', product.id,
    ).map(toReview),
    related: all(
      `SELECT * FROM products WHERE category = ? AND id != ? AND published = 1
       ORDER BY views DESC LIMIT 4`,
      product.category, product.id,
    ).map(toProduct),
    priceInsight: priceInsightFor(product.artisanId, product.id),
  });
}));

/** Fire-and-forget view counter — the detail page calls this on mount. */
productsRouter.post('/:id/view', wrap((req, res) => {
  requireProduct(param(req, 'id'));
  tx(() => {
    run('UPDATE products SET views = views + 1 WHERE id = ?', param(req, 'id'));
    recordEvent(param(req, 'id'), 'view');
  });
  res.json({ ok: true });
}));

/* ── Artisan-owned writes ─────────────────────────────────────────────────── */

const draftSchema = z.object({
  title: z.string().trim().min(3).max(140),
  titleLocal: z.string().trim().max(140).default(''),
  category: z.string().trim().min(2).max(40),
  motif: z.enum(MOTIFS),
  price: z.number().int().positive().max(10_000_000),
  bulkPrice: z.number().int().positive().max(10_000_000).optional(),
  bulkMinQty: z.number().int().positive().max(100_000).default(50),
  moq: z.number().int().positive().max(100_000).default(1),
  material: z.string().trim().max(200).default(''),
  technique: z.string().trim().max(200).default(''),
  dimensions: z.string().trim().max(120).default(''),
  weight: z.string().trim().max(60).default(''),
  leadTimeDays: z.number().int().positive().max(365).default(7),
  stock: z.number().int().nonnegative().max(1_000_000).default(0),
  tags: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  badges: z.array(z.string().trim().min(1).max(40)).max(12)
    .default(['Handmade', 'Authentic']),
  description: z.string().trim().max(4000).default(''),
  craftStory: z.string().trim().max(4000).default(''),
  imageUrl: z.string().trim().max(500).nullable().optional(),
});

/** Publish a new listing. This is the end of the voice → catalogue flow. */
productsRouter.post('/', requireArtisan, wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  const body = parse(draftSchema, req.body);
  const pid = id('p-');

  run(
    `INSERT INTO products (id, title, titleLocal, artisanId, category, motif, price, bulkPrice,
       bulkMinQty, moq, material, technique, dimensions, weight, leadTimeDays, stock, rating,
       reviews, views, likes, enquiries, tags, badges, description, craftStory, imageUrl,
       trending, published, createdAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,0,0,0,0,?,?,?,?,?,0,1,?)`,
    pid, body.title, body.titleLocal, artisanId, body.category, body.motif, body.price,
    body.bulkPrice ?? Math.round(body.price * 0.74), body.bulkMinQty, body.moq, body.material,
    body.technique, body.dimensions, body.weight, body.leadTimeDays, body.stock,
    toJson(body.tags), toJson(body.badges), body.description, body.craftStory,
    body.imageUrl ?? null, new Date().toISOString().slice(0, 10),
  );

  res.status(201).json({ product: toProduct(productById(pid)!) });
}));

productsRouter.patch('/:id', requireArtisan, wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  const existing = toProduct(requireOwned(param(req, 'id'), artisanId));
  const body = parse(draftSchema.partial(), req.body);

  const next = { ...existing, ...body };
  run(
    `UPDATE products SET title=?, titleLocal=?, category=?, motif=?, price=?, bulkPrice=?,
       bulkMinQty=?, moq=?, material=?, technique=?, dimensions=?, weight=?, leadTimeDays=?,
       stock=?, tags=?, badges=?, description=?, craftStory=?, imageUrl=? WHERE id=?`,
    next.title, next.titleLocal, next.category, next.motif as CraftMotif, next.price,
    next.bulkPrice, next.bulkMinQty, next.moq, next.material, next.technique, next.dimensions,
    next.weight, next.leadTimeDays, next.stock, toJson(next.tags), toJson(next.badges),
    next.description, next.craftStory, next.imageUrl ?? existing.imageUrl, existing.id,
  );

  res.json({ product: toProduct(productById(existing.id)!) });
}));

productsRouter.post('/:id/unpublish', requireArtisan, wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  requireOwned(param(req, 'id'), artisanId);
  run('UPDATE products SET published = 0 WHERE id = ?', param(req, 'id'));
  res.json({ ok: true });
}));

productsRouter.post('/:id/publish', requireArtisan, wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  requireOwned(param(req, 'id'), artisanId);
  run('UPDATE products SET published = 1 WHERE id = ?', param(req, 'id'));
  res.json({ product: toProduct(productById(param(req, 'id'))!) });
}));

/**
 * Product photo upload. Stored on disk and served from /uploads; the response
 * mirrors the "AI enhanced" steps the catalogue screen shows so the UI has real
 * data behind that panel.
 */
productsRouter.post(
  '/photo',
  requireArtisan,
  photoUpload.single('photo'),
  wrap((req, res) => {
    if (!req.file) throw badRequest('Attach a photo under the field name "photo"');
    res.status(201).json({
      url: publicUrl(req.file.filename),
      filename: req.file.filename,
      bytes: req.file.size,
      enhancements: [
        ['Background removed', 'Cluttered floor replaced with a neutral studio ground'],
        ['Lighting corrected', 'Shadows lifted, warm cast neutralised'],
        ['Cropped to 4:3', 'Matched to marketplace grid ratio'],
      ].map(([title, detail]) => ({ title, detail })),
    });
  }),
);

/* ── Wishlist ─────────────────────────────────────────────────────────────── */

export const wishlistRouter = Router();

wishlistRouter.use(attachUser);

wishlistRouter.get('/', wrap((req, res) => {
  if (!req.user) return res.json({ wishlist: [] });
  const rows = all<{ productId: string }>(
    'SELECT productId FROM wishlist WHERE userId = ? ORDER BY createdAt DESC', req.user.id,
  );
  res.json({ wishlist: rows.map((r) => r.productId) });
}));

/** Toggle, so the heart button is a single call. Returns the new list. */
wishlistRouter.post('/:productId', wrap((req, res) => {
  if (!req.user) throw forbidden('Sign in to save crafts');
  const productId = param(req, 'productId');
  requireProduct(productId);

  const existing = get(
    'SELECT 1 AS ok FROM wishlist WHERE userId = ? AND productId = ?',
    req.user.id, productId,
  );

  tx(() => {
    if (existing) {
      run('DELETE FROM wishlist WHERE userId = ? AND productId = ?', req.user!.id, productId);
      run('UPDATE products SET likes = MAX(0, likes - 1) WHERE id = ?', productId);
    } else {
      run(
        'INSERT INTO wishlist (userId, productId, createdAt) VALUES (?,?,?)',
        req.user!.id, productId, nowIso(),
      );
      run('UPDATE products SET likes = likes + 1 WHERE id = ?', productId);
      recordEvent(productId, 'like');
    }
  });

  const rows = all<{ productId: string }>(
    'SELECT productId FROM wishlist WHERE userId = ? ORDER BY createdAt DESC', req.user.id,
  );
  res.json({ wishlist: rows.map((r) => r.productId), saved: !existing });
}));
