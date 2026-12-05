/**
 * KALASETU schema.
 *
 * Written as idempotent DDL so the server can boot against an existing file
 * without a migration step. Lists (tags, badges, timeline steps) are stored as
 * JSON text — SQLite has no array type and the read patterns here always want
 * the whole list at once.
 */
export const SCHEMA = /* sql */ `
CREATE TABLE IF NOT EXISTS languages (
  code      TEXT PRIMARY KEY,
  native    TEXT NOT NULL,
  english   TEXT NOT NULL,
  speakers  TEXT NOT NULL,
  sort      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS categories (
  id     TEXT PRIMARY KEY,
  label  TEXT NOT NULL,
  motif  TEXT NOT NULL,
  count  INTEGER NOT NULL DEFAULT 0,
  sort   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS artisans (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  nameLocal    TEXT NOT NULL,
  craft        TEXT NOT NULL,
  village      TEXT NOT NULL,
  state        TEXT NOT NULL,
  since        INTEGER NOT NULL,
  generations  INTEGER NOT NULL,
  trustScore   INTEGER NOT NULL,
  verified     INTEGER NOT NULL DEFAULT 0,
  rating       REAL NOT NULL DEFAULT 0,
  reviews      INTEGER NOT NULL DEFAULT 0,
  languages    TEXT NOT NULL DEFAULT '[]',
  story        TEXT NOT NULL DEFAULT '',
  cluster      TEXT NOT NULL,
  motif        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY,
  role       TEXT NOT NULL CHECK (role IN ('artisan','customer')),
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL UNIQUE,
  email      TEXT,
  city       TEXT,
  company    TEXT,
  passwordHash TEXT,
  artisanId  TEXT REFERENCES artisans(id) ON DELETE SET NULL,
  lang       TEXT NOT NULL DEFAULT 'hi',
  createdAt  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  titleLocal    TEXT NOT NULL DEFAULT '',
  artisanId     TEXT NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
  category      TEXT NOT NULL,
  motif         TEXT NOT NULL,
  price         INTEGER NOT NULL,
  bulkPrice     INTEGER NOT NULL,
  bulkMinQty    INTEGER NOT NULL DEFAULT 50,
  moq           INTEGER NOT NULL DEFAULT 1,
  material      TEXT NOT NULL DEFAULT '',
  technique     TEXT NOT NULL DEFAULT '',
  dimensions    TEXT NOT NULL DEFAULT '',
  weight        TEXT NOT NULL DEFAULT '',
  leadTimeDays  INTEGER NOT NULL DEFAULT 7,
  stock         INTEGER NOT NULL DEFAULT 0,
  rating        REAL NOT NULL DEFAULT 0,
  reviews       INTEGER NOT NULL DEFAULT 0,
  views         INTEGER NOT NULL DEFAULT 0,
  likes         INTEGER NOT NULL DEFAULT 0,
  enquiries     INTEGER NOT NULL DEFAULT 0,
  tags          TEXT NOT NULL DEFAULT '[]',
  badges        TEXT NOT NULL DEFAULT '[]',
  description   TEXT NOT NULL DEFAULT '',
  craftStory    TEXT NOT NULL DEFAULT '',
  imageUrl      TEXT,
  trending      INTEGER NOT NULL DEFAULT 0,
  published     INTEGER NOT NULL DEFAULT 1,
  createdAt     TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_artisan  ON products(artisanId);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

CREATE TABLE IF NOT EXISTS schemes (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  ministry     TEXT NOT NULL,
  match        INTEGER NOT NULL DEFAULT 0,
  benefit      TEXT NOT NULL DEFAULT '',
  summary      TEXT NOT NULL DEFAULT '',
  eligibility  TEXT NOT NULL DEFAULT '[]',
  documents    TEXT NOT NULL DEFAULT '[]',
  deadline     TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL DEFAULT 'eligible',
  amount       TEXT NOT NULL DEFAULT '',
  tags         TEXT NOT NULL DEFAULT '[]',
  url          TEXT NOT NULL DEFAULT '',
  sort         INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS scheme_applications (
  id         TEXT PRIMARY KEY,
  schemeId   TEXT NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
  artisanId  TEXT NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'applied',
  note       TEXT NOT NULL DEFAULT '',
  createdAt  TEXT NOT NULL,
  UNIQUE (schemeId, artisanId)
);

CREATE TABLE IF NOT EXISTS market_signals (
  id          TEXT PRIMARY KEY,
  channel     TEXT NOT NULL,
  kind        TEXT NOT NULL,
  fitScore    INTEGER NOT NULL DEFAULT 0,
  demand      TEXT NOT NULL,
  avgPrice    INTEGER NOT NULL DEFAULT 0,
  commission  TEXT NOT NULL DEFAULT '',
  window      TEXT NOT NULL DEFAULT '',
  note        TEXT NOT NULL DEFAULT '',
  action      TEXT NOT NULL DEFAULT '',
  sort        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS enquiries (
  id         TEXT PRIMARY KEY,
  buyer      TEXT NOT NULL,
  buyerType  TEXT NOT NULL DEFAULT 'Retail',
  company    TEXT,
  city       TEXT NOT NULL DEFAULT '',
  productId  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  artisanId  TEXT NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
  userId     TEXT REFERENCES users(id) ON DELETE SET NULL,
  qty        INTEGER NOT NULL DEFAULT 1,
  budget     INTEGER NOT NULL DEFAULT 0,
  message    TEXT NOT NULL DEFAULT '',
  status     TEXT NOT NULL DEFAULT 'new',
  quote      TEXT,
  createdAt  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_enquiries_artisan ON enquiries(artisanId);

CREATE TABLE IF NOT EXISTS orders (
  id         TEXT PRIMARY KEY,
  productId  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  artisanId  TEXT NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
  userId     TEXT REFERENCES users(id) ON DELETE SET NULL,
  qty        INTEGER NOT NULL,
  total      INTEGER NOT NULL,
  buyer      TEXT NOT NULL,
  buyerCity  TEXT NOT NULL DEFAULT '',
  placedOn   TEXT NOT NULL,
  eta        TEXT NOT NULL,
  stage      TEXT NOT NULL DEFAULT 'placed',
  channel    TEXT NOT NULL DEFAULT 'Retail',
  hub        TEXT NOT NULL DEFAULT '',
  courier    TEXT NOT NULL DEFAULT '',
  rated      INTEGER,
  timeline   TEXT NOT NULL DEFAULT '[]',
  createdAt  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_artisan ON orders(artisanId);
CREATE INDEX IF NOT EXISTS idx_orders_user    ON orders(userId);

CREATE TABLE IF NOT EXISTS reviews (
  id         TEXT PRIMARY KEY,
  productId  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  orderId    TEXT REFERENCES orders(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,
  city       TEXT NOT NULL DEFAULT '',
  stars      INTEGER NOT NULL,
  at         TEXT NOT NULL DEFAULT '',
  text       TEXT NOT NULL DEFAULT '',
  tags       TEXT NOT NULL DEFAULT '[]',
  createdAt  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(productId);

CREATE TABLE IF NOT EXISTS wishlist (
  userId     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  productId  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  createdAt  TEXT NOT NULL,
  PRIMARY KEY (userId, productId)
);

CREATE TABLE IF NOT EXISTS collection_points (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  type      TEXT NOT NULL,
  state     TEXT NOT NULL DEFAULT '',
  distance  TEXT NOT NULL DEFAULT '',
  open      TEXT NOT NULL DEFAULT '',
  slot      TEXT NOT NULL DEFAULT '',
  sort      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS voice_sessions (
  id          TEXT PRIMARY KEY,
  artisanId   TEXT NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
  lang        TEXT NOT NULL DEFAULT 'hi',
  transcript  TEXT NOT NULL DEFAULT '',
  translation TEXT NOT NULL DEFAULT '',
  extracted   TEXT NOT NULL DEFAULT '{}',
  draft       TEXT NOT NULL DEFAULT '{}',
  source      TEXT NOT NULL DEFAULT 'scripted',
  createdAt   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS product_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  productId  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('view','like','enquiry','order')),
  at         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_product ON product_events(productId, kind);
`;
