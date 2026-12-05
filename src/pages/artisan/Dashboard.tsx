import { Link } from 'react-router-dom';
import {
  Mic, Eye, MessageSquare, ShoppingBag, IndianRupee, ArrowUpRight, ArrowDownRight,
  Sparkles, MapPin, Clock, ArrowRight, Landmark, TrendingUp, ChevronRight,
} from 'lucide-react';
import { PageHead, PageBody } from '../../components/PageHead';
import { Card, Badge, Button, Spark, MatchRing, Stars, inr, compact } from '../../components/ui';
import { CraftArt } from '../../components/CraftArt';
import { useStore } from '../../lib/store';
import {
  ME, MARKET_SIGNALS, COLLECTION_POINTS, productById,
} from '../../lib/registry';

export default function Dashboard() {
  const { products, enquiries, schemes, stats: S } = useStore();
  const mine = products.filter((p) => p.artisanId === ME.id);
  const newEnq = enquiries.filter((e) => e.status === 'new');
  const topScheme = schemes.at(0);
  const topMarket = MARKET_SIGNALS.at(0);

  // Built here rather than at module scope: these numbers come from the API and
  // are not known until the store has bootstrapped.
  const STATS = [
    { key: 'views',     label: 'Listing views', value: compact(S.views30d),    delta: S.viewsDelta,     icon: Eye,           series: S.viewsSeries,     tone: '#33406F' },
    { key: 'enquiries', label: 'Enquiries',     value: String(S.enquiries30d), delta: S.enquiriesDelta, icon: MessageSquare, series: S.viewsSeries.map((v) => Math.max(1, Math.round(v / 24))), tone: '#C85C36' },
    { key: 'orders',    label: 'Orders',        value: String(S.orders30d),    delta: S.ordersDelta,    icon: ShoppingBag,   series: S.earningsSeries.map((v) => Math.max(0, Math.round(v / 12))), tone: '#E09E2B' },
    { key: 'earnings',  label: 'Earnings',      value: inr(S.earnings30d),     delta: S.earningsDelta,  icon: IndianRupee,   series: S.earningsSeries,  tone: '#1E8A6E' },
  ];

  return (
    <>
      <PageHead
        eyebrow={`नमस्ते · ${ME.village}, ${ME.state}`}
        title={`Good morning, ${ME.name.split(' ')[0]}`}
        sub={`You have ${newEnq.length} new enquiries and ${mine.length} live listings. Your trust score is ${ME.trustScore} — top 8% of the ${ME.cluster}.`}
        actions={
          <>
            <Button to="/artisan/voice" variant="accent">
              <Mic className="size-4" /> Add product with voice
            </Button>
            <Button to="/artisan/orders" variant="outline">View enquiries</Button>
          </>
        }
      />

      <PageBody className="space-y-8">
        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {STATS.map((s, i) => {
            const up = s.delta >= 0;
            return (
              <Card key={s.key} className="p-5 animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="flex items-center justify-between">
                  <span className="grid size-9 place-items-center rounded-xl bg-cream-200 text-ink-700">
                    <s.icon className="size-[17px]" />
                  </span>
                  <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-bold ${
                    up ? 'bg-leaf-100 text-leaf-600' : 'bg-clay-50 text-clay-600'
                  }`}>
                    {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                    {Math.abs(s.delta)}%
                  </span>
                </div>
                <p className="mt-4 font-display text-[26px] font-600 leading-none text-ink-900 tabular-nums">{s.value}</p>
                <p className="mt-1.5 text-[12.5px] font-medium text-mud-400">{s.label} · last 30 days</p>
                <Spark data={s.series} tone={s.tone} className="mt-4" />
              </Card>
            );
          })}
        </div>

        {/* Voice CTA */}
        <Card className="relative overflow-hidden !bg-ink-900 !ring-ink-800 p-7 lg:p-9">
          <div className="absolute -right-16 -top-16 size-72 rounded-full bg-clay-700/30 blur-3xl" />
          <div className="relative flex flex-wrap items-center gap-6">
            <span className="relative grid size-16 shrink-0 place-items-center rounded-2xl bg-clay-500">
              <span className="absolute inset-0 rounded-2xl bg-clay-500 animate-pulse-ring" />
              <Mic className="relative size-7 text-white" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-[22px] font-600 text-cream-50">
                बोलकर नया प्रोडक्ट जोड़ें
              </h2>
              <p className="mt-1.5 max-w-lg text-[13.5px] leading-relaxed text-ink-400">
                Speak about your craft for thirty seconds. KALASETU writes the title, description,
                tags, price guidance and three social posts for you.
              </p>
            </div>
            <Button to="/artisan/voice" size="lg" className="!bg-cream-50 !text-ink-900 hover:!bg-white">
              Start speaking <ArrowRight className="size-4" />
            </Button>
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          {/* Recent enquiries */}
          <section>
            <div className="mb-4 flex items-end justify-between">
              <h2 className="font-display text-[20px] font-600 text-ink-900">Latest enquiries</h2>
              <Link to="/artisan/orders" className="text-[12.5px] font-semibold text-clay-500 hover:text-clay-600">
                See all {enquiries.length} →
              </Link>
            </div>
            <div className="space-y-3">
              {enquiries.slice(0, 4).map((e) => {
                const p = productById(e.productId);
                if (!p) return null;
                return (
                  <Card key={e.id} className="p-4 hover:shadow-lift transition-shadow">
                    <div className="flex items-start gap-3.5">
                      <div className="size-14 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
                        <CraftArt motif={p.motif} seed={2} className="size-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-[14px] font-semibold text-ink-900">{e.company ?? e.buyer}</p>
                          <Badge tone={e.buyerType === 'B2B' ? 'sky' : 'neutral'}>{e.buyerType}</Badge>
                          {e.status === 'new' && <Badge tone="clay">New</Badge>}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-mud-500">{e.message}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-mud-400">
                          <span className="font-semibold text-ink-700 tabular-nums">{e.qty} units</span>
                          <span>·</span>
                          <span className="tabular-nums">{inr(e.budget)}</span>
                          <span>·</span>
                          <span>{e.city}</span>
                          <span className="ml-auto flex items-center gap-1"><Clock className="size-3" />{e.at}</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>

          <div className="space-y-6">
            {/* Scheme match */}
            {topScheme && (
            <section>
              <h2 className="mb-4 font-display text-[20px] font-600 text-ink-900">Best scheme match</h2>
              <Card className="p-5">
                <div className="flex items-start gap-4">
                  <MatchRing value={topScheme.match} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold leading-snug text-ink-900">{topScheme.name}</p>
                    <p className="mt-0.5 text-[11.5px] text-mud-400">{topScheme.ministry}</p>
                  </div>
                </div>
                <p className="mt-4 text-[13px] leading-relaxed text-mud-500">{topScheme.benefit}</p>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-leaf-100 px-4 py-3">
                  <span className="text-[12px] font-semibold text-leaf-600">You are eligible</span>
                  <span className="font-display text-[16px] font-600 text-leaf-600">{topScheme.amount}</span>
                </div>
                <Button to="/artisan/schemes" variant="outline" size="sm" full className="mt-4">
                  <Landmark className="size-3.5" /> See all 6 matched schemes
                </Button>
              </Card>
            </section>
            )}

            {/* Market signal */}
            {topMarket && (
            <section>
              <h2 className="mb-4 font-display text-[20px] font-600 text-ink-900">Market opportunity</h2>
              <Card className="p-5">
                <div className="flex items-center gap-2">
                  <Badge tone="gold"><TrendingUp className="size-3" /> {topMarket.demand} demand</Badge>
                  <Badge tone="neutral">{topMarket.window}</Badge>
                </div>
                <p className="mt-3.5 text-[15px] font-semibold text-ink-900">{topMarket.channel}</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-mud-500">{topMarket.note}</p>
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-marigold-100 px-4 py-3">
                  <Sparkles className="size-4 shrink-0 text-marigold-600" />
                  <span className="text-[12px] font-semibold text-marigold-600">{topMarket.action}</span>
                </div>
                <Button to="/artisan/markets" variant="outline" size="sm" full className="mt-4">
                  Open market insights <ChevronRight className="size-3.5" />
                </Button>
              </Card>
            </section>
            )}
          </div>
        </div>

        {/* My products */}
        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-display text-[20px] font-600 text-ink-900">Your live listings</h2>
            <Link to="/artisan/products" className="text-[12.5px] font-semibold text-clay-500 hover:text-clay-600">Manage →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {mine.slice(0, 4).map((p, i) => (
              <Link key={p.id} to={`/product/${p.id}`} className="group">
                <Card className="overflow-hidden h-full hover:shadow-lift hover:-translate-y-0.5 transition-all">
                  <CraftArt motif={p.motif} seed={i} className="aspect-[4/3] w-full" />
                  <div className="p-4">
                    <h3 className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink-900">{p.title}</h3>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-display text-[17px] font-600 text-ink-900">{inr(p.price)}</span>
                      <Stars value={p.rating} size={11} />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-cream-200 pt-3 text-center">
                      {[[compact(p.views), 'views'], [String(p.likes), 'likes'], [String(p.enquiries), 'enq.']].map(([v, l]) => (
                        <div key={l}>
                          <p className="text-[13px] font-bold text-ink-800 tabular-nums">{v}</p>
                          <p className="text-[10px] text-mud-400">{l}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* Collection points */}
        <section>
          <h2 className="mb-4 font-display text-[20px] font-600 text-ink-900">Nearest collection points</h2>
          <p className="-mt-2 mb-4 max-w-2xl text-[13px] text-mud-500">
            Drop your packed order at any of these and government logistics carries it the rest of the way.
            No courier account, no pickup charges.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            {COLLECTION_POINTS.map((c) => (
              <Card key={c.name} className="p-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cream-200 text-ink-700">
                    <MapPin className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold leading-snug text-ink-900">{c.name}</p>
                    <p className="mt-0.5 text-[11.5px] text-mud-400">{c.type} · {c.distance}</p>
                  </div>
                </div>
                <dl className="mt-4 space-y-1.5 border-t border-cream-200 pt-3 text-[12px]">
                  <div className="flex justify-between"><dt className="text-mud-400">Open</dt><dd className="font-medium text-ink-800">{c.open}</dd></div>
                  <div className="flex justify-between"><dt className="text-mud-400">Pickup</dt><dd className="font-medium text-ink-800">{c.slot}</dd></div>
                </dl>
              </Card>
            ))}
          </div>
        </section>
      </PageBody>
    </>
  );
}
