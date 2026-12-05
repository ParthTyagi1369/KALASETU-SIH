/**
 * Government scheme matching.
 *
 * The prototype's match percentages were fixed numbers; here they are scored
 * against the signed-in artisan's actual profile — craft, cluster, turnover
 * proxy, verification status — so the ranking changes with the artisan.
 */
import { Router } from 'express';
import { z } from 'zod';
import { all, get, run, nowIso } from '../db/client.ts';
import { toScheme, toArtisan } from '../lib/rows.ts';
import { wrap, parse, notFound, conflict, id, param } from '../lib/http.ts';
import { requireArtisan, callerArtisanId } from '../lib/auth.ts';
import type { Artisan, Scheme } from '../domain/types.ts';

export const schemesRouter = Router();


/**
 * Relevance score, 0–100. Keyword overlap between the scheme's tags and the
 * artisan's craft/cluster does most of the work; verification and trust score
 * act as eligibility multipliers, which is how the real schemes are gated.
 */
const scoreScheme = (scheme: Scheme, artisan: Artisan, productCount: number) => {
  const haystack = [
    artisan.craft, artisan.cluster, artisan.motif, artisan.state,
  ].join(' ').toLowerCase();

  const tagHits = scheme.tags.filter((t) => haystack.includes(t.toLowerCase())).length;
  const textHits = [scheme.name, scheme.summary, scheme.benefit]
    .join(' ')
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 4 && haystack.includes(w)).length;

  let score = 40;
  score += Math.min(30, tagHits * 12);
  score += Math.min(12, textHits * 3);
  if (artisan.verified) score += 8;
  score += Math.round((artisan.trustScore / 100) * 8);
  if (productCount > 0) score += Math.min(6, productCount);

  return Math.max(35, Math.min(99, score));
};

const matchedSchemes = (artisanId: string | null) => {
  const schemes = all('SELECT * FROM schemes ORDER BY sort').map(toScheme);
  if (!artisanId) return schemes;

  const artisanRow = get('SELECT * FROM artisans WHERE id = ?', artisanId);
  if (!artisanRow) return schemes;
  const artisan = toArtisan(artisanRow);

  const productCount = Number(
    get<{ n: number }>('SELECT COUNT(*) AS n FROM products WHERE artisanId = ?', artisanId)?.n ?? 0,
  );

  const applications = new Map(
    all<{ schemeId: string; status: string }>(
      'SELECT schemeId, status FROM scheme_applications WHERE artisanId = ?', artisanId,
    ).map((r) => [r.schemeId, r.status]),
  );

  return schemes
    .map((s) => ({
      ...s,
      match: scoreScheme(s, artisan, productCount),
      status: (applications.get(s.id) as Scheme['status']) ?? s.status,
    }))
    .sort((a, b) => b.match - a.match);
};

schemesRouter.get('/', wrap((req, res) => {
  res.json({ schemes: matchedSchemes(req.user?.artisanId ?? null) });
}));

schemesRouter.get('/:id', wrap((req, res) => {
  const scheme = matchedSchemes(req.user?.artisanId ?? null).find((s) => s.id === param(req, 'id'));
  if (!scheme) throw notFound('No such scheme');
  res.json({ scheme });
}));

/** Record an application. The real flow hands off to the ministry portal. */
schemesRouter.post('/:id/apply', requireArtisan, wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  const schemeRow = get('SELECT * FROM schemes WHERE id = ?', param(req, 'id'));
  if (!schemeRow) throw notFound('No such scheme');

  const { note } = parse(
    z.object({ note: z.string().trim().max(1000).default('') }), req.body ?? {},
  );

  const existing = get(
    'SELECT 1 AS ok FROM scheme_applications WHERE schemeId = ? AND artisanId = ?',
    param(req, 'id'), artisanId,
  );
  if (existing) throw conflict('You have already applied to this scheme');

  run(
    `INSERT INTO scheme_applications (id, schemeId, artisanId, status, note, createdAt)
     VALUES (?,?,?,'applied',?,?)`,
    id('sa-'), param(req, 'id'), artisanId, note, nowIso(),
  );

  const scheme = toScheme(schemeRow);
  res.status(201).json({
    application: { schemeId: scheme.id, status: 'applied', note },
    nextSteps: scheme.documents.map((d) => `Carry ${d} to your nearest CSC or cluster office`),
    url: scheme.url,
  });
}));

schemesRouter.get('/applications/mine', requireArtisan, wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  res.json({
    applications: all(
      `SELECT a.id, a.schemeId, a.status, a.note, a.createdAt, s.name, s.ministry, s.amount
       FROM scheme_applications a JOIN schemes s ON s.id = a.schemeId
       WHERE a.artisanId = ? ORDER BY a.createdAt DESC`,
      artisanId,
    ),
  });
}));
