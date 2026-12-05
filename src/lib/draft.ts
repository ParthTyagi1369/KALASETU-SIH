/**
 * The listing draft in flight between the Voice Studio and the catalogue editor.
 *
 * Held in sessionStorage rather than React state so a reload mid-flow (or a
 * direct visit to /artisan/catalogue during a demo) still finds the work the AI
 * just produced. Cleared once the product is published.
 */
import type { ExtractedFields, VoiceDraft } from './api';

const KEY = 'ks.draft';

export interface StoredDraft {
  sessionId: string;
  lang: string;
  transcript: string;
  translation: string;
  extracted: ExtractedFields;
  draft: VoiceDraft;
  /** 'ai' when Claude wrote it, 'simulated' when the offline pipeline did. */
  source: string;
  photoUrl?: string | null;
  at: string;
}

export const saveDraft = (draft: Omit<StoredDraft, 'at'>) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...draft, at: new Date().toISOString() }));
  } catch { /* private browsing — the flow still works, just not across reloads */ }
};

export const loadDraft = (): StoredDraft | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft;
    return parsed?.draft?.title ? parsed : null;
  } catch {
    return null;
  }
};

export const patchDraft = (patch: Partial<StoredDraft>) => {
  const current = loadDraft();
  if (!current) return;
  saveDraft({ ...current, ...patch });
};

export const clearDraft = () => {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
};

/** Id of the product most recently published, for the confirmation screen. */
const PUBLISHED_KEY = 'ks.published';

export const setPublishedId = (id: string) => {
  try { sessionStorage.setItem(PUBLISHED_KEY, id); } catch { /* ignore */ }
};

export const getPublishedId = () => {
  try { return sessionStorage.getItem(PUBLISHED_KEY); } catch { return null; }
};
