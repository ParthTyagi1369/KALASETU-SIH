/**
 * The four-stage voice pipeline the artisan sees in the Voice Studio:
 *
 *   1. speech-to-text        → transcript in the artisan's own script
 *   2. translate             → English
 *   3. extract               → structured product attributes
 *   4. generate              → description, craft story, tags, social posts
 *
 * Every stage is **deterministic**: the transcript, the extracted fields and the
 * written content all come from the authored scripts in `script.ts`. No model is
 * called and there is no network dependency at runtime, which is what lets the
 * whole flow run offline and produce the same result every time.
 *
 * The stages stay separate endpoints because the studio shows them completing
 * one by one. Where a real provider would slot in:
 *
 *   - stage 1 → Bhashini (India's national speech stack)
 *   - stages 2–4 → an LLM
 *
 * The `source: 'scripted'` field on every response says plainly which it is, so
 * nothing in the UI can imply a model wrote something it did not.
 */
import {
  scriptFor, languageName, EXTRACTED, DRAFT, REWRITTEN_DESCRIPTION,
} from './script.ts';
import type { Artisan, VoiceDraft, CraftMotif } from '../domain/types.ts';

/** Provenance of a generated field. One value today; a real provider adds more. */
export type Source = 'scripted';

const SOURCE: Source = 'scripted';

const MOTIFS = [
  'pottery', 'textile', 'bamboo', 'jewellery', 'wood', 'painting', 'metal', 'leather',
] as const;

/* ── Stage 1 · speech-to-text ─────────────────────────────────────────────── */

export interface Transcription {
  chunks: string[];
  transcript: string;
  language: string;
  source: Source;
}

export const transcribe = (lang: string): Transcription => {
  const script = scriptFor(lang);
  return {
    chunks: script.chunks,
    transcript: script.chunks.join(''),
    language: script.language,
    source: SOURCE,
  };
};

/* ── Stage 2 · translation ────────────────────────────────────────────────── */

export const translate = (
  _transcript: string,
  lang: string,
): { translation: string; source: Source } => ({
  translation: scriptFor(lang).translation,
  source: SOURCE,
});

/* ── Stage 3 · attribute extraction ───────────────────────────────────────── */

export interface ExtractedField {
  label: string;
  /** The artisan's own words, in their original script. */
  local: string;
  /** The normalised English value for the listing. */
  value: string;
}

export interface Extraction {
  fields: ExtractedField[];
  category: string;
  motif: CraftMotif;
  /** Price in rupees if the speech named one. */
  priceHint: number | null;
  /** Days to make one piece if stated. */
  leadTimeDays: number | null;
}

export const extract = (
  _transcript: string,
  _translation: string,
  artisan: Artisan,
): { extraction: Extraction; source: Source } => {
  const fields = Object.entries(EXTRACTED).map(([label, v]) => ({
    label,
    local: v.local,
    value: v.value,
  }));

  return {
    extraction: {
      fields,
      category: DRAFT.category,
      // The artisan's own motif wins if the script's is not a known one.
      motif: (MOTIFS as readonly string[]).includes(DRAFT.motif)
        ? DRAFT.motif
        : artisan.motif,
      priceHint: DRAFT.price,
      leadTimeDays: 3,
    },
    source: SOURCE,
  };
};

/* ── Stage 4 · listing content ────────────────────────────────────────────── */

export const generateListing = (
  _transcript: string,
  _translation: string,
  extraction: Extraction,
  artisan: Artisan,
): { draft: VoiceDraft; source: Source } => ({
  draft: {
    ...DRAFT,
    category: extraction.category || DRAFT.category,
    motif: (MOTIFS as readonly string[]).includes(extraction.motif)
      ? extraction.motif
      : artisan.motif,
    leadTimeDays: extraction.leadTimeDays ?? DRAFT.leadTimeDays,
    price: extraction.priceHint ?? DRAFT.price,
  },
  source: SOURCE,
});

/* ── Single-field helpers used from the catalogue editor ───────────────────── */

/**
 * The catalogue editor's Rewrite action. Two authored phrasings of the same
 * facts, so pressing it repeatedly alternates rather than doing nothing.
 */
export const rewriteDescription = (
  current: string,
): { text: string; source: Source } => ({
  text: current.trim() === REWRITTEN_DESCRIPTION ? DRAFT.description : REWRITTEN_DESCRIPTION,
  source: SOURCE,
});

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** The sentence under the price slider. Composed from the computed figures. */
export const priceReason = (input: {
  marketLow: number;
  marketHigh: number;
  costBase: number;
  price: number;
  suggested: number;
  clusterMedianMargin: number;
}): { text: string; source: Source } => {
  const margin = Math.round(((input.price - input.costBase) / Math.max(1, input.price)) * 100);
  const standing = margin >= input.clusterMedianMargin ? 'at or above' : 'below';

  return {
    text:
      `Comparable pieces sell between ${inr(input.marketLow)} and ${inr(input.marketHigh)}. ` +
      `Your cost base is ${inr(input.costBase)}, so ${inr(input.price)} leaves a ${margin}% ` +
      `margin — ${standing} the ${input.clusterMedianMargin}% cluster median. Pricing at ` +
      `${inr(input.suggested)} keeps you near the market average while restoring margin.`,
    source: SOURCE,
  };
};

/* ── Status ───────────────────────────────────────────────────────────────── */

/** What the studio needs to draw the pipeline panel before recording starts. */
export const pipelineStatus = () => ({
  stages: [
    {
      key: 'stt',
      label: 'Speech-to-Text',
      sub: 'Converting audio to text in your own script',
      provider: SOURCE,
      /** The provider this stage is built to accept. */
      plannedProvider: 'Bhashini',
    },
    {
      key: 'translate',
      label: 'Language detection & translation',
      sub: 'Your language → English',
      provider: SOURCE,
      plannedProvider: 'Bhashini',
    },
    {
      key: 'extract',
      label: 'Attribute extraction',
      sub: 'Pulling product details out of free speech',
      provider: SOURCE,
      plannedProvider: 'LLM',
    },
    {
      key: 'generate',
      label: 'Content generation',
      sub: 'Description, tags and social posts',
      provider: SOURCE,
      plannedProvider: 'LLM',
    },
  ],
});

export { languageName };
