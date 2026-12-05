import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ShieldCheck, X, Sparkles, Package } from 'lucide-react';
import { ProductCard } from '../../components/ProductCard';
import { CraftArt } from '../../components/CraftArt';
import { Card, Badge, Chip, Button, Empty, inr } from '../../components/ui';
import { CATEGORIES, ARTISANS } from '../../lib/registry';
import { useStore } from '../../lib/store';

type Sort = 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'newest';

const SORTS: [Sort, string][] = [
  ['relevance', 'Most relevant'],
  ['newest', 'Newest first'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['rating', 'Highest rated'],
];

export default function Marketplace() {
  const { products } = useStore();
  const [params, setParams] = useSearchParams();
  const cat = params.get('cat') ?? 'all';

  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('relevance');
  const [maxPrice, setMaxPrice] = useState(20000);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyGI, setOnlyGI] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const setCat = (c: string) => setParams(c === 'all' ? {} : { cat: c });

  const list = useMemo(() => {
    let r = products.filter((p) => (cat === 'all' ? true : p.category === cat));
    if (q) {
      const s = q.toLowerCase();
      r = r.filter((p) =>
        (p.title + p.description + p.tags.join(' ') + p.material).toLowerCase().includes(s) ||
        ARTISANS.find((a) => a.id === p.artisanId)!.name.toLowerCase().includes(s));
    }
    r = r.filter((p) => p.price <= maxPrice);
    if (onlyVerified) r = r.filter((p) => ARTISANS.find((a) => a.id === p.artisanId)!.verified);
    if (onlyGI) r = r.filter((p) => p.badges.includes('GI Tagged'));

    const sorted = [...r];
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    if (sort === 'newest') sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === 'relevance') sorted.sort((a, b) => Number(!!b.trending) - Number(!!a.trending) || b.views - a.views);
    return sorted;
  }, [products, cat, q, sort, maxPrice, onlyVerified, onlyGI]);

  const activeFilters = (onlyVerified ? 1 : 0) + (onlyGI ? 1 : 0) + (maxPrice < 20000 ? 1 : 0);
  const clearAll = () => { setOnlyVerified(false); setOnlyGI(false); setMaxPrice(20000); };

  return (
    <>
      {/* Banner */}
      <section className="relative overflow-hidden border-b border-cream-300 bg-cream-50">
        <div className="absolute inset-0 motif-grid opacity-60" />
        <div className="absolute -right-32 -top-24 size-[420px] rounded-full bg-marigold-100/70 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-5 lg:px-8 py-10 lg:py-14">
          <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <Badge tone="clay" className="mb-4"><Sparkles className="size-3" /> 1,284 crafts · 9 traditions · 12 states</Badge>
              <h1 className="font-display text-[34px] lg:text-[44px] font-600 leading-[1.08] tracking-tight text-ink-900">
                Every artpiece has a story
              </h1>
              <p className="mt-3.5 max-w-lg text-[15px] leading-relaxed text-mud-500">
                Discover handmade products crafted with tradition and culture — bought directly from the
                artisan who made them, with no middleman in between.
              </p>

              <div className="relative mt-7 max-w-xl">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-mud-400" />
                <input
                  value={q} onChange={(e) => setQ(e.target.value)}
                  placeholder="Search crafts, artisans, products…"
                  className="h-13 w-full rounded-xl bg-white pl-12 pr-4 text-[14px] text-ink-900 shadow-soft ring-1 ring-cream-300 placeholder:text-mud-400 focus:outline-none focus:ring-2 focus:ring-ink-600"
                />
                {q && (
                  <button onClick={() => setQ('')} className="absolute right-3 top-1/2 -translate-y-1/2 grid size-7 place-items-center rounded-full text-mud-400 hover:bg-cream-200 cursor-pointer">
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="hidden lg:grid grid-cols-3 gap-3">
              {['textile', 'pottery', 'bamboo', 'jewellery', 'painting', 'wood'].map((m, i) => (
                <div key={m} className="overflow-hidden rounded-2xl ring-1 ring-cream-300 shadow-soft">
                  <CraftArt motif={m as never} seed={i + 5} className="aspect-square w-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <div className="sticky top-16 z-30 border-b border-cream-300 bg-cream-100/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-3.5">
            {CATEGORIES.map((c) => (
              <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
                {c.label} <span className="ml-1 opacity-55 tabular-nums">{c.count}</span>
              </Chip>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 lg:px-8 py-8">
        {/* Toolbar */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <p className="text-[13.5px] text-mud-500">
            <b className="text-ink-900 tabular-nums">{list.length}</b> {list.length === 1 ? 'product' : 'products'}
            {cat !== 'all' && <> in <b className="text-ink-900">{CATEGORIES.find((c) => c.id === cat)?.label}</b></>}
          </p>

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <button onClick={() => setShowFilters((s) => !s)}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3.5 text-[13px] font-semibold text-ink-800 ring-1 ring-cream-300 hover:ring-cream-400 cursor-pointer">
              <SlidersHorizontal className="size-3.5" /> Filters
              {activeFilters > 0 && (
                <span className="grid size-4.5 place-items-center rounded-full bg-clay-500 text-[10px] text-white">{activeFilters}</span>
              )}
            </button>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}
                    className="h-9 cursor-pointer rounded-lg bg-white px-3 text-[13px] font-semibold text-ink-800 ring-1 ring-cream-300 focus:outline-none focus:ring-2 focus:ring-ink-600">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>

        {showFilters && (
          <Card className="mb-6 p-5 animate-rise">
            <div className="grid gap-6 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-500">Maximum price</p>
                <input type="range" min={400} max={20000} step={100} value={maxPrice}
                       onChange={(e) => setMaxPrice(+e.target.value)}
                       className="mt-4 w-full accent-clay-500 cursor-pointer" />
                <p className="mt-1 text-[13px] font-semibold text-ink-900 tabular-nums">Up to {inr(maxPrice)}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-500">Authenticity</p>
                <div className="mt-3 space-y-2.5">
                  {[
                    ['Verified artisans only', onlyVerified, setOnlyVerified],
                    ['GI-tagged crafts only', onlyGI, setOnlyGI],
                  ].map(([label, val, set]) => (
                    <label key={label as string} className="flex cursor-pointer items-center gap-2.5">
                      <input type="checkbox" checked={val as boolean}
                             onChange={(e) => (set as (b: boolean) => void)(e.target.checked)}
                             className="size-4 accent-clay-500 cursor-pointer" />
                      <span className="text-[13px] text-ink-800">{label as string}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex items-end">
                <Button variant="ghost" size="sm" onClick={clearAll} disabled={activeFilters === 0}>
                  <X className="size-3.5" /> Clear all filters
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Grid */}
        {list.length === 0 ? (
          <Empty
            icon={<Package className="size-6" />}
            title="Nothing matches that search"
            sub="Try a broader term, clear your filters, or browse another craft category."
            action={<Button variant="outline" size="sm" onClick={() => { setQ(''); clearAll(); setCat('all'); }}>Reset everything</Button>}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((p, i) => (
              <div key={p.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                <ProductCard p={p} seed={i} />
              </div>
            ))}
          </div>
        )}

        {/* Trust strip */}
        <div className="mt-14 grid gap-4 sm:grid-cols-4">
          {[
            ['Authentic products', 'Every listing traced to a named artisan'],
            ['Support local artisans', 'Paid directly, no middleman commission'],
            ['Quality assured', 'Verified at a state craft hub before dispatch'],
            ['Safe & fair delivery', 'Government logistics, nationwide'],
          ].map(([t, d]) => (
            <Card key={t} className="p-5">
              <ShieldCheck className="size-5 text-leaf-500" />
              <p className="mt-3 text-[13.5px] font-semibold text-ink-900">{t}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-mud-500">{d}</p>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
