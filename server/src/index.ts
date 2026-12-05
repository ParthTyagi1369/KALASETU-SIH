import express from 'express';
import cors from 'cors';
import { env, isProd } from './env.ts';
import { db } from './db/client.ts';
import { seed, isEmpty } from './db/seed.ts';
import { attachUser } from './lib/auth.ts';
import { errorHandler, notFoundHandler, wrap, param } from './lib/http.ts';

import { authRouter } from './routes/auth.ts';
import { catalogRouter } from './routes/catalog.ts';
import { productsRouter, wishlistRouter } from './routes/products.ts';
import { ordersRouter } from './routes/orders.ts';
import { enquiriesRouter } from './routes/enquiries.ts';
import { reviewsRouter } from './routes/reviews.ts';
import { schemesRouter } from './routes/schemes.ts';
import { marketsRouter } from './routes/markets.ts';
import { voiceRouter } from './routes/voice.ts';
import { artisanStats } from './services/insights.ts';

/* A fresh database is seeded on first boot so `npm run dev` just works. */
if (isEmpty()) {
  seed();
  console.log('· seeded a fresh database');
}

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

/** Any localhost port, so a Vite fallback to :5174 still reaches the API. */
const isLocalhost = (origin: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);

app.use(cors({
  origin: (origin, cb) => {
    // Same-origin requests and tools like curl send no Origin header.
    if (!origin) return cb(null, true);
    if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) return cb(null, true);
    if (!isProd && isLocalhost(origin)) return cb(null, true);
    cb(new Error(`Origin ${origin} is not allowed`));
  },
  credentials: true,
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

/* One request log line, without pulling in a logging dependency. */
if (!isProd) {
  app.use((req, res, next) => {
    const started = performance.now();
    res.on('finish', () => {
      const ms = (performance.now() - started).toFixed(0);
      console.log(`${res.statusCode} ${req.method} ${req.originalUrl} · ${ms}ms`);
    });
    next();
  });
}

/* Uploaded product photos. */
app.use('/uploads', express.static(env.uploadDir, {
  maxAge: isProd ? '30d' : 0,
  fallthrough: true,
}));

/**
 * Resolves the bearer token for every route before dispatch. `attachUser` never
 * rejects — routes that require a session use `requireAuth` / `requireArtisan`.
 */
app.use('/api', attachUser);

app.get('/api/health', wrap((_req, res) => {
  const counts = ['artisans', 'products', 'orders', 'enquiries', 'reviews'].map((t) => [
    t,
    Number((db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n),
  ]);
  res.json({
    ok: true,
    service: 'kalasetu-api',
    env: env.nodeEnv,
    pipeline: 'scripted',
    counts: Object.fromEntries(counts),
    uptimeSeconds: Math.round(process.uptime()),
  });
}));

app.use('/api/auth', authRouter);
app.use('/api', catalogRouter);
app.use('/api/products', productsRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/enquiries', enquiriesRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/schemes', schemesRouter);
app.use('/api/markets', marketsRouter);
app.use('/api/voice', voiceRouter);

app.get('/api/stats/artisan/:id', wrap((req, res) => {
  res.json(artisanStats(param(req, 'id')));
}));

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.port);

server.on('listening', () => {
  console.log(
    `\n  KALASETU API · http://localhost:${env.port}\n` +
    `  database  ${env.dbFile}\n` +
    `  pipeline  scripted · no external model calls\n` +
    `  cors      ${env.corsOrigins.join(', ')}\n`,
  );
});

/**
 * Without this, a port clash takes the server down without ever saying why:
 * `listen` emits 'error', nothing is listening for it, the handle closes and the
 * process exits 0 — looking for all the world like a clean shutdown.
 */
server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `\n  Port ${env.port} is already in use — another KALASETU API is probably\n` +
      `  still running. Stop it, or start this one on a different port:\n\n` +
      `    lsof -nP -iTCP:${env.port} -sTCP:LISTEN     # find it\n` +
      `    PORT=4001 npm start                    # or move this one\n`,
    );
  } else if (err.code === 'EACCES') {
    console.error(`\n  Not allowed to bind port ${env.port}. Use a port above 1024.\n`);
  } else {
    console.error(`\n  Could not start the server: ${err.message}\n`);
  }
  process.exit(1);
});

const shutdown = (signal: string) => {
  console.log(`\n${signal} — closing`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  // Do not hang forever on a stuck connection.
  setTimeout(() => process.exit(1), 5000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
