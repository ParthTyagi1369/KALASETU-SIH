/**
 * Row → domain mappers. SQLite hands back flat rows with JSON text and 0/1
 * booleans; the frontend expects the exact shapes in `domain/types.ts`, so every
 * read goes through here rather than leaking column types into responses.
 */
import { fromJson, toBool } from '../db/client.ts';
import { relativeTime } from './time.ts';
import type {
  Artisan, Product, Scheme, Enquiry, Order, MarketSignal, Review, CraftMotif,
  CollectionPoint, Language, Category, VoiceSession, VoiceDraft,
} from '../domain/types.ts';

type Row = Record<string, unknown>;

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const int = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
};
const real = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export const toArtisan = (r: Row): Artisan => ({
  id: str(r.id),
  name: str(r.name),
  nameLocal: str(r.nameLocal),
  craft: str(r.craft),
  village: str(r.village),
  state: str(r.state),
  since: int(r.since),
  generations: int(r.generations),
  trustScore: int(r.trustScore),
  verified: toBool(r.verified),
  rating: real(r.rating),
  reviews: int(r.reviews),
  languages: fromJson<string[]>(r.languages, []),
  story: str(r.story),
  cluster: str(r.cluster),
  motif: str(r.motif, 'pottery') as CraftMotif,
});

export const toProduct = (r: Row): Product & { imageUrl: string | null } => ({
  id: str(r.id),
  title: str(r.title),
  titleLocal: str(r.titleLocal),
  artisanId: str(r.artisanId),
  category: str(r.category),
  motif: str(r.motif, 'pottery') as CraftMotif,
  price: int(r.price),
  bulkPrice: int(r.bulkPrice),
  bulkMinQty: int(r.bulkMinQty, 50),
  moq: int(r.moq, 1),
  material: str(r.material),
  technique: str(r.technique),
  dimensions: str(r.dimensions),
  weight: str(r.weight),
  leadTimeDays: int(r.leadTimeDays, 7),
  stock: int(r.stock),
  rating: real(r.rating),
  reviews: int(r.reviews),
  views: int(r.views),
  likes: int(r.likes),
  enquiries: int(r.enquiries),
  tags: fromJson<string[]>(r.tags, []),
  badges: fromJson<string[]>(r.badges, []),
  description: str(r.description),
  craftStory: str(r.craftStory),
  createdAt: str(r.createdAt),
  ...(toBool(r.trending) ? { trending: true } : {}),
  imageUrl: typeof r.imageUrl === 'string' && r.imageUrl ? r.imageUrl : null,
});

export const toScheme = (r: Row): Scheme => ({
  id: str(r.id),
  name: str(r.name),
  ministry: str(r.ministry),
  match: int(r.match),
  benefit: str(r.benefit),
  summary: str(r.summary),
  eligibility: fromJson<string[]>(r.eligibility, []),
  documents: fromJson<string[]>(r.documents, []),
  deadline: str(r.deadline),
  status: str(r.status, 'eligible') as Scheme['status'],
  amount: str(r.amount),
  tags: fromJson<string[]>(r.tags, []),
  url: str(r.url),
});

export const toMarketSignal = (r: Row): MarketSignal => ({
  id: str(r.id),
  channel: str(r.channel),
  kind: str(r.kind, 'marketplace') as MarketSignal['kind'],
  fitScore: int(r.fitScore),
  demand: str(r.demand, 'Steady') as MarketSignal['demand'],
  avgPrice: int(r.avgPrice),
  commission: str(r.commission),
  window: str(r.window),
  note: str(r.note),
  action: str(r.action),
});

export const toReview = (r: Row): Review => ({
  id: str(r.id),
  productId: str(r.productId),
  name: str(r.name),
  city: str(r.city),
  stars: int(r.stars),
  at: relativeTime(str(r.createdAt)),
  text: str(r.text),
  tags: fromJson<string[]>(r.tags, []),
});

export const toEnquiry = (r: Row): Enquiry & { quote: string | null } => ({
  id: str(r.id),
  buyer: str(r.buyer),
  buyerType: str(r.buyerType, 'Retail') as Enquiry['buyerType'],
  ...(typeof r.company === 'string' && r.company ? { company: r.company } : {}),
  city: str(r.city),
  productId: str(r.productId),
  qty: int(r.qty),
  budget: int(r.budget),
  message: str(r.message),
  at: relativeTime(str(r.createdAt)),
  status: str(r.status, 'new') as Enquiry['status'],
  quote: typeof r.quote === 'string' && r.quote ? r.quote : null,
});

export const toOrder = (r: Row): Order => ({
  id: str(r.id),
  productId: str(r.productId),
  qty: int(r.qty),
  total: int(r.total),
  buyer: str(r.buyer),
  buyerCity: str(r.buyerCity),
  placedOn: str(r.placedOn),
  eta: str(r.eta),
  stage: str(r.stage, 'placed') as Order['stage'],
  channel: str(r.channel, 'Retail') as Order['channel'],
  hub: str(r.hub),
  courier: str(r.courier),
  ...(r.rated == null ? {} : { rated: int(r.rated) }),
  timeline: fromJson<Order['timeline']>(r.timeline, []),
});

export const toCollectionPoint = (r: Row): CollectionPoint => ({
  id: str(r.id),
  name: str(r.name),
  type: str(r.type),
  state: str(r.state),
  distance: str(r.distance),
  open: str(r.open),
  slot: str(r.slot),
});

export const toLanguage = (r: Row): Language => ({
  code: str(r.code),
  native: str(r.native),
  english: str(r.english),
  speakers: str(r.speakers),
});

export const toCategory = (r: Row): Category => ({
  id: str(r.id),
  label: str(r.label),
  motif: str(r.motif, 'pottery') as CraftMotif,
  count: int(r.count),
});

export const toVoiceSession = (r: Row): VoiceSession => ({
  id: str(r.id),
  artisanId: str(r.artisanId),
  lang: str(r.lang, 'hi'),
  transcript: str(r.transcript),
  translation: str(r.translation),
  extracted: fromJson<VoiceSession['extracted']>(r.extracted, {}),
  draft: fromJson<VoiceDraft>(r.draft, {} as VoiceDraft),
  source: str(r.source, 'scripted') as VoiceSession['source'],
  createdAt: str(r.createdAt),
});
