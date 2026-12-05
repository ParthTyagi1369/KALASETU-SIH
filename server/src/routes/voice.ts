/**
 * The Voice Studio API.
 *
 * The four stages are separate endpoints on purpose: the studio shows a live
 * pipeline, and each request completing is what advances that display. A
 * one-shot `/process` runs all four for callers that just want the result.
 */
import { Router } from 'express';
import { z } from 'zod';
import { get, run, toJson, nowIso } from '../db/client.ts';
import { toArtisan, toVoiceSession } from '../lib/rows.ts';
import { wrap, parse, notFound, id, param } from '../lib/http.ts';
import { requireArtisan, callerArtisanId } from '../lib/auth.ts';
import {
  transcribe, translate, extract, generateListing, rewriteDescription, pipelineStatus,
} from '../ai/pipeline.ts';
import type { Extraction } from '../ai/pipeline.ts';
import type { Artisan } from '../domain/types.ts';

export const voiceRouter = Router();

voiceRouter.use(requireArtisan);

const artisanOf = (artisanId: string): Artisan => {
  const row = get('SELECT * FROM artisans WHERE id = ?', artisanId);
  if (!row) throw notFound('Your artisan profile is missing');
  return toArtisan(row);
};

const sessionRow = (sid: string) => get('SELECT * FROM voice_sessions WHERE id = ?', sid);

const requireSession = (sid: string, artisanId: string) => {
  const row = sessionRow(sid);
  if (!row) throw notFound('No such voice session');
  const session = toVoiceSession(row);
  if (session.artisanId !== artisanId) throw notFound('No such voice session');
  return session;
};

/** What the studio needs to render the pipeline panel before recording starts. */
voiceRouter.get('/status', wrap((_req, res) => res.json(pipelineStatus())));

/* ── Stage 1 · start a session and transcribe ─────────────────────────────── */

voiceRouter.post('/sessions', wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  const { lang } = parse(
    z.object({ lang: z.string().trim().min(2).max(5).default('hi') }), req.body ?? {},
  );

  const stt = transcribe(lang);
  const sid = id('vs-');

  run(
    `INSERT INTO voice_sessions (id, artisanId, lang, transcript, translation, extracted,
       draft, source, createdAt)
     VALUES (?,?,?,?,'','{}','{}',?,?)`,
    sid, artisanId, lang, stt.transcript, stt.source, nowIso(),
  );

  res.status(201).json({
    sessionId: sid,
    lang,
    language: stt.language,
    // The studio streams these chunk by chunk to mimic live dictation.
    chunks: stt.chunks,
    transcript: stt.transcript,
    source: stt.source,
  });
}));

/* ── Stage 2 · translate ──────────────────────────────────────────────────── */

voiceRouter.post('/sessions/:id/translate', wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  const session = requireSession(param(req, 'id'), artisanId);

  const { translation, source } = translate(session.transcript, session.lang);
  run('UPDATE voice_sessions SET translation = ? WHERE id = ?', translation, session.id);

  res.json({ sessionId: session.id, translation, source });
}));

/* ── Stage 3 · extract attributes ─────────────────────────────────────────── */

voiceRouter.post('/sessions/:id/extract', wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  const session = requireSession(param(req, 'id'), artisanId);
  const artisan = artisanOf(artisanId);

  const { extraction, source } = extract(
    session.transcript, session.translation, artisan,
  );

  // Reshaped into the label → {local, value} map the studio renders.
  const extracted = Object.fromEntries(
    extraction.fields.map((f) => [f.label, { local: f.local, value: f.value }]),
  );

  run(
    'UPDATE voice_sessions SET extracted = ?, draft = ? WHERE id = ?',
    toJson(extracted), toJson({ _extraction: extraction }), session.id,
  );

  res.json({
    sessionId: session.id,
    extracted,
    fields: extraction.fields,
    category: extraction.category,
    motif: extraction.motif,
    priceHint: extraction.priceHint,
    leadTimeDays: extraction.leadTimeDays,
    source,
  });
}));

/* ── Stage 4 · generate the listing ───────────────────────────────────────── */

voiceRouter.post('/sessions/:id/generate', wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  const session = requireSession(param(req, 'id'), artisanId);
  const artisan = artisanOf(artisanId);

  const stored = session.draft as unknown as { _extraction?: Extraction };
  const extraction: Extraction = stored?._extraction ?? {
    fields: Object.entries(session.extracted).map(([label, v]) => ({
      label, local: v.local, value: v.value,
    })),
    category: artisan.motif,
    motif: artisan.motif,
    priceHint: null,
    leadTimeDays: null,
  };

  const { draft, source } = generateListing(
    session.transcript, session.translation, extraction, artisan,
  );

  run(
    'UPDATE voice_sessions SET draft = ?, source = ? WHERE id = ?',
    toJson(draft), source, session.id,
  );

  res.json({ sessionId: session.id, draft, source });
}));

/** All four stages in one call. */
voiceRouter.post('/process', wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  const artisan = artisanOf(artisanId);
  const { lang } = parse(
    z.object({ lang: z.string().trim().min(2).max(5).default('hi') }), req.body ?? {},
  );

  const stt = transcribe(lang);
  const { translation } = translate(stt.transcript, lang);
  const { extraction } = extract(stt.transcript, translation, artisan);
  const { draft, source } = generateListing(stt.transcript, translation, extraction, artisan);

  const extracted = Object.fromEntries(
    extraction.fields.map((f) => [f.label, { local: f.local, value: f.value }]),
  );

  const sid = id('vs-');
  run(
    `INSERT INTO voice_sessions (id, artisanId, lang, transcript, translation, extracted,
       draft, source, createdAt)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    sid, artisanId, lang, stt.transcript, translation, toJson(extracted), toJson(draft),
    source, nowIso(),
  );

  res.status(201).json({
    sessionId: sid,
    lang,
    language: stt.language,
    chunks: stt.chunks,
    transcript: stt.transcript,
    translation,
    extracted,
    draft,
    source,
  });
}));

voiceRouter.get('/sessions/:id', wrap((req, res) => {
  const artisanId = callerArtisanId(req);
  res.json({ session: requireSession(param(req, 'id'), artisanId) });
}));

/** Rewrite one field — the catalogue editor's "Rewrite" button. */
voiceRouter.post('/rewrite', wrap((req, res) => {
  const body = parse(
    z.object({
      text: z.string().trim().min(10).max(4000),
      title: z.string().trim().max(140).default(''),
      material: z.string().trim().max(200).default(''),
      technique: z.string().trim().max(200).default(''),
    }),
    req.body,
  );

  const { text, source } = rewriteDescription(body.text);

  res.json({ text, source });
}));
