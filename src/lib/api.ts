/**
 * Typed client for the KALASETU API.
 *
 * In dev, Vite proxies `/api` and `/uploads` to the server on :4000, so the
 * default base URL is same-origin. Set VITE_API_URL to point a deployed
 * frontend at a separately hosted backend.
 */
import type {
  Artisan, Product, Scheme, Enquiry, Order, MarketSignal, Review, CraftMotif,
} from '../data/types';

export const API_BASE = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '');

const TOKEN_KEY = 'ks.token';

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};

export const setToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* private browsing — the session simply won't persist */ }
};

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Skip the Authorization header even when a token is stored. */
  anonymous?: boolean;
  signal?: AbortSignal;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const token = opts.anonymous ? null : getToken();
  const isForm = opts.body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? (opts.body ? 'POST' : 'GET'),
      headers: {
        ...(isForm || opts.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: isForm ? (opts.body as FormData) : opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (err) {
    // Network-level failure — the caller decides whether to fall back offline.
    throw new ApiError(0, (err as Error).message || 'Could not reach the KALASETU server');
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const payload: unknown = text ? safeJson(text) : null;

  if (!response.ok) {
    const record = payload as { error?: string; details?: unknown } | null;
    throw new ApiError(
      response.status,
      record?.error ?? `Request failed with ${response.status}`,
      record?.details,
    );
  }

  return payload as T;
}

const safeJson = (text: string): unknown => {
  try { return JSON.parse(text); } catch { return text; }
};

/* ── Shapes returned by the API ───────────────────────────────────────────── */

export interface Language { code: string; native: string; english: string; speakers: string }
export interface Category { id: string; label: string; motif: CraftMotif; count: number }
export interface CollectionPoint {
  id: string; name: string; type: string; state: string;
  distance: string; open: string; slot: string;
}

export interface ArtisanStats {
  views30d: number; viewsDelta: number;
  enquiries30d: number; enquiriesDelta: number;
  orders30d: number; ordersDelta: number;
  earnings30d: number; earningsDelta: number;
  earningsSeries: number[]; viewsSeries: number[];
}

export interface PriceInsight {
  yourPrice: number; suggested: number;
  marketLow: number; marketHigh: number; marketAvg: number;
  materialCost: number; labourCost: number; logisticsCost: number;
  reason: string; history: number[];
}

export interface SessionUser {
  id: string; role: 'artisan' | 'customer'; name: string; phone: string;
  email: string | null; city: string | null; company: string | null;
  artisanId: string | null; lang: string;
}

export interface Session { token: string; user: SessionUser; artisan: Artisan | null }

export interface PipelineStage {
  key: string;
  label: string;
  sub: string;
  /** How this stage is produced today. */
  provider: 'scripted';
  /** The provider the stage is built to accept — shown as "planned". */
  plannedProvider: string;
}

export interface Bootstrap {
  languages: Language[];
  categories: Category[];
  artisans: Artisan[];
  products: Product[];
  reviews: Review[];
  schemes: Scheme[];
  marketSignals: MarketSignal[];
  collectionPoints: CollectionPoint[];
  orders: Order[];
  enquiries: Enquiry[];
  wishlist: string[];
  stats: ArtisanStats | null;
  priceInsight: PriceInsight;
  pipeline: { stages: PipelineStage[] };
}

export interface VoiceDraft {
  title: string; titleLocal: string; category: string; motif: CraftMotif;
  material: string; technique: string; dimensions: string; weight: string;
  leadTimeDays: number; price: number;
  description: string; craftStory: string;
  tags: string[];
  social: { platform: string; text: string }[];
}

export type ExtractedFields = Record<string, { local: string; value: string }>;

export interface VoiceSessionStart {
  sessionId: string; lang: string; language: string;
  chunks: string[]; transcript: string; source: string;
}

export interface Quote {
  unit: number; isBulk: boolean; subtotal: number; gst: number;
  saved: number; total: number; leadTimeDays: number;
  stock: number; bulkMinQty: number;
}

export interface ProductDraftInput {
  title: string; titleLocal?: string; category: string; motif: CraftMotif;
  price: number; bulkPrice?: number; bulkMinQty?: number; moq?: number;
  material?: string; technique?: string; dimensions?: string; weight?: string;
  leadTimeDays?: number; stock?: number;
  tags?: string[]; badges?: string[];
  description?: string; craftStory?: string; imageUrl?: string | null;
}

/* ── Endpoints ────────────────────────────────────────────────────────────── */

export const api = {
  health: () => request<{ ok: boolean; ai: { enabled: boolean } }>('/health', { anonymous: true }),

  bootstrap: (signal?: AbortSignal) => request<Bootstrap>('/bootstrap', { signal }),

  auth: {
    demo: (role: 'artisan' | 'customer') =>
      request<Session>('/auth/demo', { body: { role }, anonymous: true }),
    requestOtp: (phone: string) =>
      request<{ sent: boolean; registered: boolean; devCode?: string; message: string }>(
        '/auth/request-otp', { body: { phone }, anonymous: true }),
    verifyOtp: (input: { phone: string; code: string; name?: string; role?: string }) =>
      request<Session>('/auth/verify-otp', { body: input, anonymous: true }),
    me: () => request<{ user: SessionUser; artisan: Artisan | null }>('/auth/me'),
    demoAccounts: () =>
      request<{ otp: string | null; accounts: Record<string, unknown>[] }>(
        '/auth/demo-accounts', { anonymous: true }),
  },

  products: {
    list: (params: Record<string, string | number | undefined>) => {
      const search = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== '') search.set(k, String(v));
      }
      return request<{ products: Product[]; total: number }>(`/products?${search}`);
    },
    detail: (id: string) =>
      request<{
        product: Product; artisan: Artisan | null; reviews: Review[];
        related: Product[]; priceInsight: PriceInsight;
      }>(`/products/${id}`),
    view: (id: string) => request<{ ok: true }>(`/products/${id}/view`, { method: 'POST' }),
    create: (draft: ProductDraftInput) =>
      request<{ product: Product }>('/products', { body: draft }),
    update: (id: string, patch: Partial<ProductDraftInput>) =>
      request<{ product: Product }>(`/products/${id}`, { method: 'PATCH', body: patch }),
    unpublish: (id: string) =>
      request<{ ok: true }>(`/products/${id}/unpublish`, { method: 'POST' }),
    uploadPhoto: (file: File) => {
      const form = new FormData();
      form.append('photo', file);
      return request<{
        url: string; filename: string; bytes: number;
        enhancements: { title: string; detail: string }[];
      }>('/products/photo', { body: form });
    },
  },

  wishlist: {
    get: () => request<{ wishlist: string[] }>('/wishlist'),
    toggle: (productId: string) =>
      request<{ wishlist: string[]; saved: boolean }>(`/wishlist/${productId}`, { method: 'POST' }),
  },

  orders: {
    mine: () => request<{ orders: Order[] }>('/orders'),
    detail: (id: string) =>
      request<{ order: Order; product: Product | null; artisan: Artisan | null; review: Review | null }>(
        `/orders/${id}`),
    quote: (input: { productId: string; qty: number; channel: Order['channel'] }) =>
      request<Quote>('/orders/quote', { body: input }),
    place: (input: {
      productId: string; qty: number; channel: Order['channel'];
      message?: string; buyer?: string; buyerCity?: string;
    }) => request<{ order: Order }>('/orders', { body: input }),
    advance: (id: string, stage?: Order['stage']) =>
      request<{ order: Order }>(`/orders/${id}/advance`, { body: stage ? { stage } : {} }),
  },

  enquiries: {
    mine: () => request<{ enquiries: Enquiry[] }>('/enquiries'),
    create: (input: {
      productId: string; qty: number; message: string;
      buyerType: Enquiry['buyerType']; budget?: number; company?: string; city?: string;
    }) => request<{ enquiry: Enquiry }>('/enquiries', { body: input }),
    update: (id: string, patch: { status?: Enquiry['status']; quote?: string }) =>
      request<{ enquiry: Enquiry }>(`/enquiries/${id}`, { method: 'PATCH', body: patch }),
  },

  reviews: {
    create: (input: { orderId: string; stars: number; text?: string; tags?: string[] }) =>
      request<{ review: Review; product: Product; artisan: Artisan | null }>(
        '/reviews', { body: input }),
  },

  schemes: {
    list: () => request<{ schemes: Scheme[] }>('/schemes'),
    apply: (id: string, note?: string) =>
      request<{ application: { schemeId: string; status: string }; nextSteps: string[]; url: string }>(
        `/schemes/${id}/apply`, { body: { note: note ?? '' } }),
    applications: () =>
      request<{ applications: Record<string, unknown>[] }>('/schemes/applications/mine'),
  },

  markets: {
    signals: (productId?: string) =>
      request<{ signals: MarketSignal[]; product?: Product }>(
        `/markets/signals${productId ? `?productId=${productId}` : ''}`),
    priceInsight: (productId?: string) =>
      request<PriceInsight & { costBase: number; clusterMedianMargin: number; reasonSource: string }>(
        `/markets/price-insight${productId ? `?productId=${productId}` : ''}`),
  },

  voice: {
    status: () => request<{ stages: PipelineStage[] }>('/voice/status'),
    start: (lang: string) =>
      request<VoiceSessionStart>('/voice/sessions', { body: { lang } }),
    translate: (sessionId: string) =>
      request<{ translation: string; source: string }>(
        `/voice/sessions/${sessionId}/translate`, { method: 'POST' }),
    extract: (sessionId: string) =>
      request<{
        extracted: ExtractedFields; category: string; motif: CraftMotif;
        priceHint: number | null; leadTimeDays: number | null; source: string;
      }>(`/voice/sessions/${sessionId}/extract`, { method: 'POST' }),
    generate: (sessionId: string) =>
      request<{ draft: VoiceDraft; source: string }>(
        `/voice/sessions/${sessionId}/generate`, { method: 'POST' }),
    rewrite: (input: { text: string; title?: string; material?: string; technique?: string }) =>
      request<{ text: string; source: string }>('/voice/rewrite', { body: input }),
  },
};
