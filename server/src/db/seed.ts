/**
 * Seeds the database from the curated KALASETU dataset in `seed-data.ts`.
 *
 * Idempotent: run it as often as you like. Rows are upserted by primary key, so
 * demo edits to seeded records are restored while anything created at runtime
 * (new products, orders, enquiries) is left alone. `--force` wipes first.
 */
import { db, run, tx, toJson, fromBool, nowIso } from './client.ts';
import { parseRelative } from '../lib/time.ts';
import {
  LANGUAGES, CATEGORIES, ARTISANS, PRODUCTS, SCHEMES, MARKET_SIGNALS,
  REVIEWS, ENQUIRIES, ORDERS, COLLECTION_POINTS,
} from './seed-data.ts';

const TABLES = [
  'product_events', 'voice_sessions', 'wishlist', 'reviews', 'orders',
  'enquiries', 'scheme_applications', 'products', 'users', 'artisans',
  'schemes', 'market_signals', 'collection_points', 'categories', 'languages',
];

export function wipe() {
  db.exec('PRAGMA foreign_keys = OFF');
  for (const t of TABLES) db.exec(`DELETE FROM ${t}`);
  db.exec('PRAGMA foreign_keys = ON');
}

const artisanOf = (productId: string) =>
  PRODUCTS.find((p) => p.id === productId)?.artisanId ?? ARTISANS[0].id;

export function seed() {
  const at = nowIso();

  tx(() => {
    LANGUAGES.forEach((l, i) =>
      run(
        `INSERT INTO languages (code, native, english, speakers, sort) VALUES (?,?,?,?,?)
         ON CONFLICT(code) DO UPDATE SET native=excluded.native, english=excluded.english,
           speakers=excluded.speakers, sort=excluded.sort`,
        l.code, l.native, l.english, l.speakers, i,
      ));

    CATEGORIES.forEach((c, i) =>
      run(
        `INSERT INTO categories (id, label, motif, count, sort) VALUES (?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET label=excluded.label, motif=excluded.motif,
           count=excluded.count, sort=excluded.sort`,
        c.id, c.label, c.motif, c.count, i,
      ));

    for (const a of ARTISANS) {
      run(
        `INSERT INTO artisans (id, name, nameLocal, craft, village, state, since, generations,
           trustScore, verified, rating, reviews, languages, story, cluster, motif)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, nameLocal=excluded.nameLocal, craft=excluded.craft,
           village=excluded.village, state=excluded.state, since=excluded.since,
           generations=excluded.generations, trustScore=excluded.trustScore,
           verified=excluded.verified, rating=excluded.rating, reviews=excluded.reviews,
           languages=excluded.languages, story=excluded.story, cluster=excluded.cluster,
           motif=excluded.motif`,
        a.id, a.name, a.nameLocal, a.craft, a.village, a.state, a.since, a.generations,
        a.trustScore, fromBool(a.verified), a.rating, a.reviews, toJson(a.languages),
        a.story, a.cluster, a.motif,
      );
    }

    // One login per artisan, plus a demo buyer. Phones are deterministic so the
    // OTP flow can be demoed without a directory: artisan a1 → 9000000001.
    ARTISANS.forEach((a, i) => {
      run(
        `INSERT INTO users (id, role, name, phone, email, city, company, passwordHash,
           artisanId, lang, createdAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, phone=excluded.phone, artisanId=excluded.artisanId`,
        `u-${a.id}`, 'artisan', a.name, `900000000${i + 1}`, null, a.village, null, null,
        a.id, 'hi', at,
      );
    });

    run(
      `INSERT INTO users (id, role, name, phone, email, city, company, passwordHash,
         artisanId, lang, createdAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, phone=excluded.phone`,
      'u-buyer', 'customer', 'Ananya Rao', '9800000001', 'buyer@kalasetu.demo',
      'Bengaluru', null, null, null, 'en', at,
    );

    for (const p of PRODUCTS) {
      run(
        `INSERT INTO products (id, title, titleLocal, artisanId, category, motif, price, bulkPrice,
           bulkMinQty, moq, material, technique, dimensions, weight, leadTimeDays, stock, rating,
           reviews, views, likes, enquiries, tags, badges, description, craftStory, imageUrl,
           trending, published, createdAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           title=excluded.title, titleLocal=excluded.titleLocal, category=excluded.category,
           motif=excluded.motif, price=excluded.price, bulkPrice=excluded.bulkPrice,
           bulkMinQty=excluded.bulkMinQty, moq=excluded.moq, material=excluded.material,
           technique=excluded.technique, dimensions=excluded.dimensions, weight=excluded.weight,
           leadTimeDays=excluded.leadTimeDays, stock=excluded.stock, rating=excluded.rating,
           reviews=excluded.reviews, views=excluded.views, likes=excluded.likes,
           enquiries=excluded.enquiries, tags=excluded.tags, badges=excluded.badges,
           description=excluded.description, craftStory=excluded.craftStory,
           trending=excluded.trending`,
        p.id, p.title, p.titleLocal, p.artisanId, p.category, p.motif, p.price, p.bulkPrice,
        p.bulkMinQty, p.moq, p.material, p.technique, p.dimensions, p.weight, p.leadTimeDays,
        p.stock, p.rating, p.reviews, p.views, p.likes, p.enquiries, toJson(p.tags),
        toJson(p.badges), p.description, p.craftStory, null, fromBool(!!p.trending), 1,
        p.createdAt,
      );
    }

    SCHEMES.forEach((s, i) =>
      run(
        `INSERT INTO schemes (id, name, ministry, match, benefit, summary, eligibility, documents,
           deadline, status, amount, tags, url, sort)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, ministry=excluded.ministry, match=excluded.match,
           benefit=excluded.benefit, summary=excluded.summary, eligibility=excluded.eligibility,
           documents=excluded.documents, deadline=excluded.deadline, amount=excluded.amount,
           tags=excluded.tags, url=excluded.url, sort=excluded.sort`,
        s.id, s.name, s.ministry, s.match, s.benefit, s.summary, toJson(s.eligibility),
        toJson(s.documents), s.deadline, s.status, s.amount, toJson(s.tags), s.url, i,
      ));

    MARKET_SIGNALS.forEach((m, i) =>
      run(
        `INSERT INTO market_signals (id, channel, kind, fitScore, demand, avgPrice, commission,
           window, note, action, sort)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           channel=excluded.channel, kind=excluded.kind, fitScore=excluded.fitScore,
           demand=excluded.demand, avgPrice=excluded.avgPrice, commission=excluded.commission,
           window=excluded.window, note=excluded.note, action=excluded.action, sort=excluded.sort`,
        m.id, m.channel, m.kind, m.fitScore, m.demand, m.avgPrice, m.commission,
        m.window, m.note, m.action, i,
      ));

    COLLECTION_POINTS.forEach((c, i) =>
      run(
        `INSERT INTO collection_points (id, name, type, state, distance, open, slot, sort)
         VALUES (?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, type=excluded.type, distance=excluded.distance,
           open=excluded.open, slot=excluded.slot, sort=excluded.sort`,
        `cp${i + 1}`, c.name, c.type, ARTISANS[0].state, c.distance, c.open, c.slot, i,
      ));

    for (const e of ENQUIRIES) {
      run(
        `INSERT INTO enquiries (id, buyer, buyerType, company, city, productId, artisanId, userId,
           qty, budget, message, status, quote, createdAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           buyer=excluded.buyer, buyerType=excluded.buyerType, company=excluded.company,
           city=excluded.city, qty=excluded.qty, budget=excluded.budget,
           message=excluded.message, status=excluded.status`,
        e.id, e.buyer, e.buyerType, e.company ?? null, e.city, e.productId,
        artisanOf(e.productId), null, e.qty, e.budget, e.message, e.status, null,
        parseRelative(e.at),
      );
    }

    // Seeded orders are attributed to the artisan's own login. The prototype has
    // one demo identity that walks both journeys — the artisan fulfils the order
    // and the same session can track and rate it — so ownership has to cover
    // both sides. The buyer names on each order are the names of record.
    for (const o of ORDERS) {
      run(
        `INSERT INTO orders (id, productId, artisanId, userId, qty, total, buyer, buyerCity,
           placedOn, eta, stage, channel, hub, courier, rated, timeline, createdAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           qty=excluded.qty, total=excluded.total, buyer=excluded.buyer,
           buyerCity=excluded.buyerCity, placedOn=excluded.placedOn, eta=excluded.eta,
           stage=excluded.stage, channel=excluded.channel, hub=excluded.hub,
           courier=excluded.courier, rated=excluded.rated, timeline=excluded.timeline`,
        o.id, o.productId, artisanOf(o.productId), `u-${artisanOf(o.productId)}`, o.qty, o.total,
        o.buyer, o.buyerCity,
        o.placedOn, o.eta, o.stage, o.channel, o.hub, o.courier, o.rated ?? null,
        toJson(o.timeline), parseRelative(o.placedOn),
      );
    }

    for (const r of REVIEWS) {
      run(
        `INSERT INTO reviews (id, productId, orderId, name, city, stars, at, text, tags, createdAt)
         VALUES (?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, city=excluded.city, stars=excluded.stars, at=excluded.at,
           text=excluded.text, tags=excluded.tags`,
        r.id, r.productId, null, r.name, r.city, r.stars, r.at, r.text, toJson(r.tags),
        parseRelative(r.at),
      );
    }

    // Two saved crafts to start with, matching the prototype. Seeded for both
    // demo identities so the wishlist is populated whichever one signs in.
    for (const userId of [`u-${ARTISANS[0].id}`, 'u-buyer']) {
      for (const productId of ['p4', 'p7']) {
        run(
          `INSERT INTO wishlist (userId, productId, createdAt) VALUES (?,?,?)
           ON CONFLICT(userId, productId) DO NOTHING`,
          userId, productId, at,
        );
      }
    }
  });
}

/** Rows exist? Used by the server to seed a fresh database on first boot. */
export const isEmpty = () =>
  (db.prepare('SELECT COUNT(*) AS n FROM products').get() as { n: number }).n === 0;

const invokedDirectly =
  process.argv[1] && import.meta.url === `file://${process.argv[1]}`;

if (invokedDirectly) {
  if (process.argv.includes('--force')) {
    wipe();
    console.log('· wiped every table');
  }
  seed();
  console.log(
    `✓ seeded ${ARTISANS.length} artisans · ${PRODUCTS.length} products · ` +
    `${SCHEMES.length} schemes · ${ORDERS.length} orders · ${ENQUIRIES.length} enquiries`,
  );
}
