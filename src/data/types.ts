export type CraftMotif =
  | 'pottery' | 'textile' | 'bamboo' | 'jewellery'
  | 'wood' | 'painting' | 'metal' | 'leather';

export interface Artisan {
  id: string;
  name: string;
  nameLocal: string;
  craft: string;
  village: string;
  state: string;
  since: number;          // year the family craft began
  generations: number;
  trustScore: number;     // 0–100
  verified: boolean;
  rating: number;
  reviews: number;
  languages: string[];
  story: string;
  cluster: string;
  motif: CraftMotif;
}

export interface Product {
  id: string;
  title: string;
  titleLocal: string;
  artisanId: string;
  category: string;
  motif: CraftMotif;
  price: number;
  bulkPrice: number;
  bulkMinQty: number;
  moq: number;
  material: string;
  technique: string;
  dimensions: string;
  weight: string;
  leadTimeDays: number;
  stock: number;
  rating: number;
  reviews: number;
  views: number;
  likes: number;
  enquiries: number;
  tags: string[];
  badges: string[];
  description: string;
  craftStory: string;
  createdAt: string;
  trending?: boolean;
}

export interface Scheme {
  id: string;
  name: string;
  ministry: string;
  match: number;          // RAG relevance %
  benefit: string;
  summary: string;
  eligibility: string[];
  documents: string[];
  deadline: string;
  status: 'eligible' | 'applied' | 'action-needed';
  amount: string;
  tags: string[];
  url: string;
}

export interface Enquiry {
  id: string;
  buyer: string;
  buyerType: 'B2B' | 'Retail';
  company?: string;
  city: string;
  productId: string;
  qty: number;
  budget: number;
  message: string;
  at: string;
  status: 'new' | 'quoted' | 'accepted' | 'declined';
}

export type OrderStage = 'placed' | 'verified' | 'packed' | 'transit' | 'delivered';

export interface Order {
  id: string;
  productId: string;
  qty: number;
  total: number;
  buyer: string;
  buyerCity: string;
  placedOn: string;
  eta: string;
  stage: OrderStage;
  channel: 'Retail' | 'Bulk B2B';
  hub: string;
  courier: string;
  rated?: number;
  timeline: { stage: OrderStage; label: string; sub: string; at: string; done: boolean }[];
}

export interface MarketSignal {
  id: string;
  channel: string;
  kind: 'marketplace' | 'exhibition' | 'export' | 'institutional';
  fitScore: number;
  demand: 'Rising' | 'Steady' | 'Peak' | 'Seasonal';
  avgPrice: number;
  commission: string;
  window: string;
  note: string;
  action: string;
}

export interface Review {
  id: string;
  productId: string;
  name: string;
  city: string;
  stars: number;
  at: string;
  text: string;
  tags: string[];
}
