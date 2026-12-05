import { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  Heart, Share2, ShieldCheck, Truck, Package, ArrowLeft, BookOpen, MapPin,
  Award, Leaf, Sparkles, ChevronRight, MessageSquare, Clock,
} from 'lucide-react';
import { Card, Badge, Button, Tabs, Stars, useToast, inr, compact } from '../../components/ui';
import { CraftArt, ArtisanAvatar } from '../../components/CraftArt';
import { ProductCard } from '../../components/ProductCard';
import { artisanById, CATEGORIES } from '../../lib/registry';
import { useStore } from '../../lib/store';
import { api } from '../../lib/api';

const BADGE_ICON: Record<string, typeof Award> = {
  'GI Tagged': Award, 'Handmade': Sparkles, 'Eco-friendly': Leaf, 'Fair Trade': ShieldCheck,
  'Authentic': ShieldCheck, 'Natural Dye': Leaf, 'Child Safe': ShieldCheck, 'Non-Toxic': Leaf,
  'Silk Mark': Award, 'Handloom': Award, 'Lead Free': Leaf, 'Hallmarked': Award,
  'One of One': Sparkles, 'Rare Craft': Award, 'Heirloom': Award,
};

export default function ProductDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { products, reviews: allReviews, wishlist, toggleWish } = useStore();
  const [tab, setTab] = useState<'story' | 'details' | 'reviews'>('story');
  const [shot, setShot] = useState(0);

  /**
   * Counts the view server-side. Fire-and-forget: a failed count must never
   * stop the page rendering, and it is what moves the artisan's dashboard.
   */
  useEffect(() => {
    if (!id) return;
    void api.products.view(id).catch(() => undefined);
  }, [id]);

  const p = products.find((x) => x.id === id);
  if (!p) return <Navigate to="/marketplace" replace />;

  const a = artisanById(p.artisanId);
  const reviews = allReviews.filter((r) => r.productId === p.id);
  const wished = wishlist.includes(p.id);
  const related = products.filter((x) => x.id !== p.id && (x.category === p.category || x.artisanId === p.artisanId)).slice(0, 4);
  const off = Math.round((1 - p.bulkPrice / p.price) * 100);

  return (
    <div className="mx-auto max-w-7xl px-5 lg:px-8 py-6 lg:py-9">
      <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-mud-500 hover:text-ink-800 transition">
        <ArrowLeft className="size-4" /> Back to marketplace
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        {/* ── Gallery ── */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card className="overflow-hidden">
            <div className="relative">
              <CraftArt motif={p.motif} seed={shot} className="aspect-square w-full" />
              <div className="absolute left-4 top-4 flex flex-col gap-1.5">
                {p.badges.slice(0, 2).map((b) => (
                  <Badge key={b} tone="ink" className="!bg-ink-900/85 backdrop-blur">{b}</Badge>
                ))}
              </div>
              <button onClick={() => toggleWish(p.id)}
                      className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/90 backdrop-blur transition hover:bg-white cursor-pointer">
                <Heart className={`size-[18px] ${wished ? 'fill-clay-500 text-clay-500' : 'text-mud-500'}`} />
              </button>
            </div>
          </Card>

          <div className="mt-3 grid grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <button key={i} onClick={() => setShot(i)}
                      className={`overflow-hidden rounded-xl ring-2 transition cursor-pointer ${
                        shot === i ? 'ring-ink-800' : 'ring-cream-300 hover:ring-cream-400'
                      }`}>
                <CraftArt motif={p.motif} seed={i} className="aspect-square w-full" />
              </button>
            ))}
          </div>

          <Card className="mt-4 p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Buying this piece</p>
            <dl className="mt-3.5 space-y-3 text-[12.5px]">
              {[
                ['Ships from', `${a.village}, ${a.state}`],
                ['Verified at', `${a.state} State Craft Hub`],
                ['Made to order', `${p.leadTimeDays} days per piece`],
                ['Bulk minimum', `${p.moq} units`],
                ['Returns', '7 days, damage in transit'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-cream-200 pb-2.5 last:border-0 last:pb-0">
                  <dt className="shrink-0 text-mud-400">{k}</dt>
                  <dd className="text-right font-semibold text-ink-900">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {p.badges.map((b) => {
              const I = BADGE_ICON[b] ?? ShieldCheck;
              return (
                <div key={b} className="flex flex-col items-center gap-1.5 rounded-xl bg-white px-2 py-3 text-center ring-1 ring-cream-300">
                  <I className="size-4 text-leaf-500" />
                  <span className="text-[10.5px] font-semibold leading-tight text-mud-600">{b}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Info ── */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="clay">{CATEGORIES.find((c) => c.id === p.category)?.label ?? p.category}</Badge>
            {p.trending && <Badge tone="gold">Trending now</Badge>}
            {p.stock < 15 && <Badge tone="neutral">Only {p.stock} left</Badge>}
          </div>

          <h1 className="mt-3.5 font-display text-[30px] lg:text-[36px] font-600 leading-[1.12] tracking-tight text-ink-900">
            {p.title}
          </h1>
          <p className="mt-1.5 font-display text-[17px] text-mud-400">{p.titleLocal}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            {p.rating > 0 && (
              <span className="flex items-center gap-2">
                <Stars value={p.rating} />
                <span className="text-[13px] font-semibold text-ink-900 tabular-nums">{p.rating}</span>
                <span className="text-[13px] text-mud-400">({p.reviews} reviews)</span>
              </span>
            )}
            <span className="text-[13px] text-mud-400 tabular-nums">{compact(p.views)} views</span>
            <span className="text-[13px] text-mud-400 tabular-nums">{p.enquiries} enquiries</span>
          </div>

          {/* Price */}
          <Card className="mt-6 p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Retail price</p>
                <p className="mt-1 font-display text-[34px] font-600 leading-none text-ink-900">{inr(p.price)}</p>
                <p className="mt-1.5 text-[12px] text-mud-400">Inclusive of all taxes · free delivery</p>
              </div>
              <div className="rounded-xl bg-leaf-100 px-4 py-3 text-right">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-leaf-600">Bulk price</p>
                <p className="mt-1 font-display text-[24px] font-600 leading-none text-leaf-600">{inr(p.bulkPrice)}</p>
                <p className="mt-1 text-[11px] text-leaf-600/80">at {p.bulkMinQty}+ units · save {off}%</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <Button to={`/product/${p.id}/enquiry`} variant="accent" size="lg" className="flex-1 min-w-48">
                <MessageSquare className="size-4" /> Send enquiry / Order
              </Button>
              <Button variant="outline" size="lg" onClick={() => toggleWish(p.id)}>
                <Heart className={`size-4 ${wished ? 'fill-clay-500 text-clay-500' : ''}`} />
              </Button>
              <Button variant="outline" size="lg" onClick={() => toast('Product link copied')}>
                <Share2 className="size-4" />
              </Button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-cream-200 pt-4">
              {[
                [Truck, 'Free delivery', 'Government logistics'],
                [Package, `${p.leadTimeDays} day lead`, `${p.stock} in stock`],
                [ShieldCheck, 'Hub verified', 'Authenticity checked'],
              ].map(([Icon, t, d]) => {
                const I = Icon as typeof Truck;
                return (
                  <div key={t as string} className="text-center">
                    <I className="mx-auto size-4 text-ink-600" />
                    <p className="mt-1.5 text-[12px] font-semibold text-ink-900">{t as string}</p>
                    <p className="text-[10.5px] text-mud-400">{d as string}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Artisan strip */}
          <Card className="mt-5 p-5">
            <div className="flex items-center gap-4">
              <ArtisanAvatar motif={a.motif} name={a.name} className="size-14" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[15px] font-semibold text-ink-900">{a.name}</p>
                  {a.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-leaf-100 px-2 py-0.5 text-[10.5px] font-bold text-leaf-600">
                      <ShieldCheck className="size-3" /> Verified
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-[12px] text-mud-400">
                  <MapPin className="size-3" /> {a.village}, {a.state} · {a.cluster}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="flex items-center gap-1.5">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-cream-200">
                      <div className="h-full rounded-full bg-leaf-500" style={{ width: `${a.trustScore}%` }} />
                    </div>
                    <span className="text-[11px] font-bold text-leaf-600 tabular-nums">{a.trustScore}</span>
                  </span>
                  <span className="text-[11px] text-mud-400">trust score</span>
                </div>
              </div>
              <div className="hidden shrink-0 text-right sm:block">
                <p className="font-display text-[22px] font-600 text-ink-900">{a.generations}</p>
                <p className="text-[10.5px] text-mud-400">generations</p>
              </div>
            </div>
          </Card>

          {/* Tabs */}
          <div className="mt-8">
            <Tabs
              tabs={[
                { id: 'story', label: 'Craft Story' },
                { id: 'details', label: 'Details' },
                { id: 'reviews', label: 'Reviews', count: reviews.length },
              ]}
              value={tab} onChange={setTab}
            />

            <div className="mt-5">
              {tab === 'story' && (
                <div className="space-y-5 animate-rise">
                  <Card className="relative overflow-hidden p-6">
                    <div className="absolute inset-0 motif-grid opacity-50" />
                    <div className="relative">
                      <div className="flex items-center gap-2 text-clay-500">
                        <BookOpen className="size-4" />
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em]">Story behind this artpiece</span>
                      </div>
                      <p className="mt-4 text-[15px] leading-[1.75] text-ink-800">{p.craftStory}</p>

                      <figure className="mt-6 border-l-3 border-marigold-500 pl-5">
                        <blockquote className="font-display text-[17px] leading-[1.6] italic text-ink-900">
                          “{a.story}”
                        </blockquote>
                        <figcaption className="mt-3 flex items-center gap-2.5">
                          <ArtisanAvatar motif={a.motif} name={a.name} className="size-8" />
                          <span className="text-[12.5px] text-mud-500">
                            <b className="text-ink-900">{a.name}</b> · {a.craft}
                          </span>
                        </figcaption>
                      </figure>
                    </div>
                  </Card>

                  <div className="grid gap-4 sm:grid-cols-3">
                    {[
                      [String(a.generations), 'generations of this craft'],
                      [String(a.since), 'family practice began'],
                      [`${p.leadTimeDays} days`, 'to make one piece'],
                    ].map(([k, v]) => (
                      <Card key={v} className="p-5 text-center">
                        <p className="font-display text-[26px] font-600 text-ink-900 tabular-nums">{k}</p>
                        <p className="mt-1 text-[12px] leading-snug text-mud-500">{v}</p>
                      </Card>
                    ))}
                  </div>

                  <Card className="p-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Where it comes from</p>
                    <div className="mt-4 flex items-center gap-3">
                      {[
                        [a.village, 'Workshop'],
                        [a.cluster.split(' ')[0], 'Cluster hub'],
                        ['All India', 'Delivery'],
                      ].map(([t, s], i, arr) => (
                        <div key={t} className="flex flex-1 items-center gap-3">
                          <div className="min-w-0 flex-1 rounded-xl bg-cream-100 px-3 py-2.5 text-center ring-1 ring-cream-200">
                            <p className="truncate text-[12.5px] font-semibold text-ink-900">{t}</p>
                            <p className="text-[10.5px] text-mud-400">{s}</p>
                          </div>
                          {i < arr.length - 1 && <ChevronRight className="size-4 shrink-0 text-mud-400" />}
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {tab === 'details' && (
                <div className="space-y-5 animate-rise">
                  <Card className="p-6">
                    <p className="text-[14.5px] leading-[1.75] text-ink-800">{p.description}</p>
                  </Card>
                  <Card className="p-6">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Specifications</h3>
                    <dl className="mt-4 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
                      {[
                        ['Material', p.material],
                        ['Technique', p.technique],
                        ['Dimensions', p.dimensions],
                        ['Weight', p.weight],
                        ['Lead time', `${p.leadTimeDays} days`],
                        ['Minimum order', `${p.moq} units for bulk`],
                        ['In stock', `${p.stock} units`],
                        ['Craft cluster', a.cluster],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 border-b border-cream-200 pb-2.5">
                          <dt className="shrink-0 text-[12.5px] text-mud-400">{k}</dt>
                          <dd className="text-right text-[12.5px] font-semibold text-ink-900">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </Card>
                  <Card className="p-6">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Tags</h3>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {p.tags.map((t) => (
                        <span key={t} className="rounded-full bg-cream-100 px-3 py-1.5 text-[12px] font-medium text-mud-600 ring-1 ring-cream-200">
                          #{t}
                        </span>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {tab === 'reviews' && (
                <div className="space-y-4 animate-rise">
                  {reviews.length === 0 ? (
                    <Card className="p-8 text-center">
                      <p className="text-[14px] font-semibold text-ink-900">No reviews yet</p>
                      <p className="mt-1 text-[13px] text-mud-500">This listing is new — be the first to order and review it.</p>
                    </Card>
                  ) : (
                    <>
                      <Card className="flex flex-wrap items-center gap-8 p-6">
                        <div className="text-center">
                          <p className="font-display text-[42px] font-600 leading-none text-ink-900">{p.rating}</p>
                          <Stars value={p.rating} className="mt-2" />
                          <p className="mt-1.5 text-[11.5px] text-mud-400">{p.reviews} reviews</p>
                        </div>
                        <div className="flex-1 min-w-48 space-y-1.5">
                          {[5, 4, 3, 2, 1].map((s) => {
                            const pct = s === 5 ? 72 : s === 4 ? 21 : s === 3 ? 5 : s === 2 ? 1 : 1;
                            return (
                              <div key={s} className="flex items-center gap-2.5">
                                <span className="w-3 text-[11px] text-mud-400 tabular-nums">{s}</span>
                                <div className="h-1.5 flex-1 rounded-full bg-cream-200">
                                  <div className="h-full rounded-full bg-marigold-500" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="w-8 text-right text-[11px] text-mud-400 tabular-nums">{pct}%</span>
                              </div>
                            );
                          })}
                        </div>
                      </Card>

                      {reviews.map((r) => (
                        <Card key={r.id} className="p-5">
                          <div className="flex items-start gap-3.5">
                            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-cream-200 text-[13px] font-semibold text-ink-700">
                              {r.name.split(' ').map((w) => w[0]).join('')}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <span className="text-[13.5px] font-semibold text-ink-900">{r.name}</span>
                                <span className="text-[11.5px] text-mud-400">{r.city}</span>
                                <Stars value={r.stars} size={12} />
                                <span className="ml-auto flex items-center gap-1 text-[11.5px] text-mud-400">
                                  <Clock className="size-3" />{r.at}
                                </span>
                              </div>
                              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-800">{r.text}</p>
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {r.tags.map((t) => <Badge key={t} tone="leaf">{t}</Badge>)}
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 font-display text-[24px] font-600 tracking-tight text-ink-900">You may also like</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r, i) => <ProductCard key={r.id} p={r} seed={i + 2} />)}
          </div>
        </section>
      )}
    </div>
  );
}
