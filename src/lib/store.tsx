import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import {
  api, ApiError, getToken, setToken,
  type ArtisanStats, type Bootstrap, type PriceInsight, type ProductDraftInput,
  type SessionUser,
} from './api';
import {
  hydrate, setMe, setProducts, setReviews, setSchemes, upsertArtisan,
  LANGUAGES, ARTISAN_STATS, PRICE_INSIGHT,
} from './registry';
import {
  ORDERS as MOCK_ORDERS,
  ENQUIRIES as MOCK_ENQUIRIES,
  PRODUCTS as MOCK_PRODUCTS,
} from '../data/mock';
import type { Artisan, Product, Order, Enquiry, Review, Scheme } from '../data/types';

type Status = 'loading' | 'ready' | 'offline';

interface Store {
  /** 'offline' means the API could not be reached and mock data is on screen. */
  status: Status;
  error: string | null;
  reload: () => Promise<void>;

  user: SessionUser | null;
  me: Artisan | null;
  signIn: (role: 'artisan' | 'customer') => Promise<void>;
  signOut: () => void;

  lang: string;
  setLang: (code: string) => void;
  langLabel: string;

  products: Product[];
  artisans: Artisan[];
  reviews: Review[];
  schemes: Scheme[];
  stats: ArtisanStats;
  priceInsight: PriceInsight;

  wishlist: string[];
  orders: Order[];
  enquiries: Enquiry[];

  publishProduct: (draft: ProductDraftInput) => Promise<Product>;
  updateProduct: (id: string, patch: Partial<ProductDraftInput>) => Promise<Product>;
  toggleWish: (productId: string) => Promise<void>;
  placeOrder: (input: {
    productId: string; qty: number; channel: Order['channel']; message?: string;
  }) => Promise<Order>;
  rateOrder: (
    orderId: string, input: { stars: number; text?: string; tags?: string[] },
  ) => Promise<void>;
  advanceOrder: (orderId: string) => Promise<void>;
  addEnquiry: (input: {
    productId: string; qty: number; message: string;
    buyerType: Enquiry['buyerType']; budget?: number;
  }) => Promise<Enquiry>;
  setEnquiryStatus: (
    id: string, status: Enquiry['status'], quote?: string,
  ) => Promise<void>;
  applyToScheme: (schemeId: string) => Promise<string[]>;
  refreshSchemes: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export const useStore = () => {
  const value = useContext(Ctx);
  if (!value) throw new Error('useStore must be used inside <StoreProvider>');
  return value;
};

const readLang = () => {
  try { return localStorage.getItem('ks.lang') ?? 'hi'; } catch { return 'hi'; }
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);

  const [user, setUser] = useState<SessionUser | null>(null);
  const [me, setMeState] = useState<Artisan | null>(null);
  const [lang, setLangState] = useState(readLang);

  const [products, setProductList] = useState<Product[]>([]);
  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [reviews, setReviewList] = useState<Review[]>([]);
  const [schemes, setSchemeList] = useState<Scheme[]>([]);
  const [stats, setStats] = useState<ArtisanStats>(ARTISAN_STATS);
  const [priceInsight, setPriceInsight] = useState<PriceInsight>(PRICE_INSIGHT);

  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);

  /** Guards against a second bootstrap from React's development double-mount. */
  const booting = useRef(false);

  const applyBootstrap = useCallback((data: Bootstrap) => {
    hydrate(data);
    setProductList(data.products);
    setArtisans(data.artisans);
    setReviewList(data.reviews);
    setSchemeList(data.schemes);
    setWishlist(data.wishlist);
    setOrders(data.orders);
    setEnquiries(data.enquiries);
    if (data.stats) setStats(data.stats);
    if (data.priceInsight) setPriceInsight(data.priceInsight);
  }, []);

  /**
   * Falls back to the bundled dataset so the prototype still demos with no
   * server running — the README's offline promise.
   */
  const goOffline = useCallback((message: string) => {
    setStatus('offline');
    setError(message);
    setProductList([...MOCK_PRODUCTS]);
    setOrders([...MOCK_ORDERS]);
    setEnquiries([...MOCK_ENQUIRIES]);
    setWishlist(['p4', 'p7']);
  }, []);

  const boot = useCallback(async () => {
    setStatus('loading');
    setError(null);

    try {
      // Sign in before bootstrapping: the payload is scoped to the caller.
      if (!getToken()) {
        const session = await api.auth.demo('artisan');
        setToken(session.token);
        setUser(session.user);
        setMe(session.artisan);
        setMeState(session.artisan);
      } else {
        try {
          const current = await api.auth.me();
          setUser(current.user);
          setMe(current.artisan);
          setMeState(current.artisan);
        } catch (err) {
          // A stale or revoked token — start a fresh demo session.
          if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
            setToken(null);
            const session = await api.auth.demo('artisan');
            setToken(session.token);
            setUser(session.user);
            setMe(session.artisan);
            setMeState(session.artisan);
          } else {
            throw err;
          }
        }
      }

      applyBootstrap(await api.bootstrap());
      setStatus('ready');
    } catch (err) {
      const apiErr = err as ApiError;
      // status 0 is a network failure; 502/503/504 is the dev proxy reporting
      // that nothing is listening behind it. Both mean "server not running".
      const unreachable = apiErr.status === 0 || apiErr.status >= 502;
      goOffline(
        unreachable
          ? 'Cannot reach the KALASETU server — start it with `npm run dev:api`. Showing bundled demo data.'
          : `${apiErr.message} — showing bundled demo data.`,
      );
    }
  }, [applyBootstrap, goOffline]);

  useEffect(() => {
    if (booting.current) return;
    booting.current = true;
    void boot();
  }, [boot]);

  /* Mirror the live product/review/scheme lists into the sync registry. */
  useEffect(() => { setProducts(products); }, [products]);
  useEffect(() => { setReviews(reviews); }, [reviews]);
  useEffect(() => { setSchemes(schemes); }, [schemes]);

  const signIn = useCallback(async (role: 'artisan' | 'customer') => {
    const session = await api.auth.demo(role);
    setToken(session.token);
    setUser(session.user);
    setMe(session.artisan);
    setMeState(session.artisan);
    applyBootstrap(await api.bootstrap());
    setStatus('ready');
  }, [applyBootstrap]);

  const signOut = useCallback(() => {
    setToken(null);
    setUser(null);
    setMeState(null);
    setWishlist([]);
    setOrders([]);
    setEnquiries([]);
  }, []);

  const value = useMemo<Store>(() => ({
    status,
    error,
    reload: boot,

    user,
    me,
    signIn,
    signOut,

    lang,
    setLang: (code) => {
      try { localStorage.setItem('ks.lang', code); } catch { /* ignore */ }
      setLangState(code);
    },
    langLabel: LANGUAGES.find((l) => l.code === lang)?.native ?? 'हिन्दी',

    products,
    artisans,
    reviews,
    schemes,
    stats,
    priceInsight,

    wishlist,
    orders,
    enquiries,

    publishProduct: async (draft) => {
      const { product } = await api.products.create(draft);
      setProductList((prev) => [product, ...prev.filter((p) => p.id !== product.id)]);
      return product;
    },

    updateProduct: async (id, patch) => {
      const { product } = await api.products.update(id, patch);
      setProductList((prev) => prev.map((p) => (p.id === product.id ? product : p)));
      return product;
    },

    toggleWish: async (productId) => {
      // Optimistic: the heart must respond to the tap, not to the round trip.
      const previous = wishlist;
      setWishlist((w) =>
        w.includes(productId) ? w.filter((x) => x !== productId) : [...w, productId]);
      try {
        const { wishlist: next } = await api.wishlist.toggle(productId);
        setWishlist(next);
      } catch {
        setWishlist(previous);
      }
    },

    placeOrder: async (input) => {
      const { order } = await api.orders.place(input);
      setOrders((prev) => [order, ...prev]);
      // Stock moved and an enquiry may have been filed alongside the order.
      void api.bootstrap().then(applyBootstrap).catch(() => undefined);
      return order;
    },

    rateOrder: async (orderId, input) => {
      const result = await api.reviews.create({ orderId, ...input });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, rated: input.stars } : o)));
      setReviewList((prev) => [result.review, ...prev]);
      setProductList((prev) =>
        prev.map((p) => (p.id === result.product.id ? result.product : p)));
      upsertArtisan(result.artisan);
      if (result.artisan && result.artisan.id === me?.id) setMeState(result.artisan);
      setArtisans((prev) =>
        result.artisan
          ? prev.map((a) => (a.id === result.artisan!.id ? result.artisan! : a))
          : prev);
    },

    advanceOrder: async (orderId) => {
      const { order } = await api.orders.advance(orderId);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
    },

    addEnquiry: async (input) => {
      const { enquiry } = await api.enquiries.create(input);
      setEnquiries((prev) => [enquiry, ...prev]);
      return enquiry;
    },

    setEnquiryStatus: async (id, nextStatus, quote) => {
      const previous = enquiries;
      setEnquiries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status: nextStatus } : e)));
      try {
        const { enquiry } = await api.enquiries.update(id, { status: nextStatus, quote });
        setEnquiries((prev) => prev.map((e) => (e.id === id ? enquiry : e)));
      } catch {
        setEnquiries(previous);
      }
    },

    applyToScheme: async (schemeId) => {
      const result = await api.schemes.apply(schemeId);
      setSchemeList((prev) =>
        prev.map((s) => (s.id === schemeId ? { ...s, status: 'applied' } : s)));
      return result.nextSteps;
    },

    refreshSchemes: async () => {
      const { schemes: next } = await api.schemes.list();
      setSchemeList(next);
    },
  }), [
    status, error, boot, user, me, signIn, signOut, lang, products, artisans, reviews,
    schemes, stats, priceInsight, wishlist, orders, enquiries, applyBootstrap,
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Re-exported for pages that read the signed-in artisan directly. */
export { ME } from './registry';
