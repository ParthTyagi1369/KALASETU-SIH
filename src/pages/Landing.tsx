import { Link } from 'react-router-dom';
import {
  Mic, Sparkles, Languages, Landmark, Store, Truck,
  ArrowRight, Play, Quote, TrendingUp, Users, ShieldCheck, IndianRupee,
  Megaphone, MessageSquare,
} from 'lucide-react';
import { Button, Card, Badge, SectionTitle, Stars, inr } from '../components/ui';
import { CraftArt, ArtisanAvatar } from '../components/CraftArt';
import { PRODUCTS, ARTISANS, CATEGORIES } from '../lib/registry';

const PROBLEM_MAP = [
  { p: 'Digital literacy barrier',  s: 'Voice-based interaction',          icon: Mic },
  { p: 'Language barrier',          s: 'Twelve regional languages',        icon: Languages },
  { p: 'Difficult product listing', s: 'AI-generated catalogues',          icon: Sparkles },
  { p: 'Limited marketing skills',  s: 'AI-written promotional content',   icon: Megaphone },
  { p: 'Low scheme awareness',      s: 'Personalised RAG recommendations', icon: Landmark },
  { p: 'Limited market access',     s: 'Direct digital marketplace',       icon: Store },
  { p: 'Poor customer connectivity', s: 'Direct buyer enquiries',          icon: MessageSquare },
  { p: 'Chronic underpricing',      s: 'Cost & market-based price guidance', icon: IndianRupee },
  { p: 'Poor last-mile logistics',  s: 'Post office & CSC collection',     icon: Truck },
];

const STEPS = [
  { n: '01', t: 'Choose your language', d: 'Twelve Indian languages. The whole console speaks back in the one you pick.' },
  { n: '02', t: 'Speak about your craft', d: 'One tap on the mic. Describe the piece the way you would to a customer at a fair.' },
  { n: '03', t: 'AI writes the listing', d: 'Speech becomes structured product data, a polished description, tags and social posts.' },
  { n: '04', t: 'Review and publish', d: 'Check what the AI wrote, add a photo, and your product goes live across the marketplace.' },
];

export default function Landing() {
  const featured = PRODUCTS.filter((p) => p.trending).slice(0, 4);

  return (
    <>
      {/* ─────────────────────────────  HERO  ───────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 motif-grid opacity-70" />
        <div className="absolute -right-40 -top-40 size-[560px] rounded-full bg-marigold-100/60 blur-3xl" />
        <div className="absolute -left-52 top-40 size-[460px] rounded-full bg-clay-50/70 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 lg:px-8 pt-16 pb-14 lg:pt-24 lg:pb-20">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="animate-rise">
              <Badge tone="clay" className="mb-5 !px-3 !py-1.5 !text-[11px]">
                <Sparkles className="size-3" /> Smart India Hackathon 2026 · SIH26090
              </Badge>

              <h1 className="font-display text-[42px] leading-[1.05] sm:text-[56px] lg:text-[64px] font-600 tracking-[-0.03em] text-ink-900">
                The artisan speaks.
                <br />
                <span className="relative inline-block">
                  <span className="relative z-10">The market listens.</span>
                  <svg className="absolute -bottom-1 left-0 w-full" height="14" viewBox="0 0 300 14" preserveAspectRatio="none">
                    <path d="M2 9 Q75 2 150 8 T298 6" fill="none" stroke="#E09E2B" strokeWidth="4" strokeLinecap="round" opacity=".7" />
                  </svg>
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-mud-500">
                KALASETU turns an artisan's voice — in Hindi, Tamil, Bengali or nine other languages —
                into a professional product listing, a matched set of government schemes, and a direct
                line to buyers. No forms. No typing. No middlemen.
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <Button to="/language" size="lg" variant="accent">
                  <Mic className="size-[18px]" />
                  Start with your voice
                </Button>
                <Button to="/marketplace" size="lg" variant="outline">
                  <Play className="size-4" /> Browse the marketplace
                </Button>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                {[
                  { k: '1,284', v: 'Products listed' },
                  { k: '12', v: 'Languages' },
                  { k: '₹1.6 Cr', v: 'Artisan earnings' },
                  { k: '6', v: 'Schemes matched' },
                ].map((s) => (
                  <div key={s.v}>
                    <p className="font-display text-2xl font-600 text-ink-900 tabular-nums">{s.k}</p>
                    <p className="text-[12px] font-medium text-mud-400">{s.v}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Voice card mock */}
            <div className="relative animate-rise" style={{ animationDelay: '120ms' }}>
              <div className="absolute -inset-6 rounded-[36px] bg-gradient-to-br from-marigold-100/70 to-clay-50/70 blur-2xl" />
              <Card className="relative overflow-hidden !rounded-[28px] !shadow-lift">
                <div className="bg-ink-900 px-6 py-5">
                  <div className="flex items-center gap-3">
                    <span className="relative grid size-12 place-items-center rounded-full bg-clay-500">
                      <span className="absolute inset-0 rounded-full bg-clay-500 animate-pulse-ring" />
                      <Mic className="relative size-5 text-white" />
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-cream-100">सुन रहे हैं…</p>
                      <p className="text-[11px] text-ink-400">Listening in Hindi</p>
                    </div>
                    <div className="ml-auto flex items-end gap-[3px] h-7">
                      {[0.4, 0.9, 0.6, 1, 0.5, 0.8, 0.35].map((h, i) => (
                        <span key={i} className="w-[3px] rounded-full bg-marigold-500 origin-bottom animate-bar"
                              style={{ height: `${h * 100}%`, animationDelay: `${i * 110}ms` }} />
                      ))}
                    </div>
                  </div>
                  <p className="mt-4 font-display text-[15px] leading-relaxed text-cream-100">
                    “मैं बांस की टोकरी बनाता हूँ — यह पूरी तरह हाथ से बुनी जाती है।”
                  </p>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-leaf-500">
                    <Sparkles className="size-3.5" /> AI ने समझा · AI understood
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                    {[
                      ['उत्पाद', 'Bamboo Fruit Basket'],
                      ['श्रेणी', 'Bamboo Craft'],
                      ['सामग्री', 'Kanak Kaich Bamboo'],
                      ['क्षेत्र', 'Bariyatu, Jharkhand'],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-cream-100 px-3.5 py-2.5 ring-1 ring-cream-200">
                        <dt className="text-[11px] font-semibold text-mud-400">{k}</dt>
                        <dd className="mt-0.5 text-[13px] font-semibold text-ink-900 leading-snug">{v}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-5 flex items-center gap-3 rounded-xl bg-leaf-100 px-4 py-3">
                    <span className="grid size-8 place-items-center rounded-lg bg-leaf-500 text-white text-[13px] font-bold">₹</span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-leaf-600">Suggested price ₹925</p>
                      <p className="text-[11px] text-leaf-600/70">Your price ₹799 · 22% below cluster median</p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────  PROBLEM → SOLUTION  ───────────────────── */}
      <section className="mx-auto max-w-7xl px-5 lg:px-8 py-16 lg:py-20">
        <SectionTitle
          eyebrow="How it addresses the problem"
          title="Nine barriers, one bridge"
          sub="Every feature in KALASETU exists because an artisan told a researcher it was the thing standing between their craft and a customer."
        />
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {PROBLEM_MAP.map((m, i) => (
            <Card key={m.p} className="group p-5 hover:shadow-lift hover:-translate-y-0.5 transition-all animate-rise"
                  style={{ animationDelay: `${i * 50}ms` }}>
              <div className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cream-200 text-ink-700 group-hover:bg-clay-500 group-hover:text-white transition-colors">
                  <m.icon className="size-[18px]" />
                </span>
                <div>
                  <p className="text-[12.5px] font-medium text-mud-400 line-through decoration-clay-300 decoration-2">{m.p}</p>
                  <p className="mt-1 text-[15px] font-semibold text-ink-900 leading-snug">{m.s}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* ────────────────────────────  STEPS  ───────────────────────────── */}
      <section className="bg-ink-900 py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-marigold-500 mb-2">The artisan workflow</p>
          <h2 className="font-display text-3xl lg:text-[38px] font-600 tracking-tight text-cream-50 max-w-2xl">
            From a spoken sentence to a live listing in under four minutes.
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-card bg-ink-700 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="group bg-ink-900 p-7 hover:bg-ink-800 transition-colors">
                <span className="font-display text-[40px] font-600 leading-none text-ink-700 group-hover:text-marigold-500 transition-colors">
                  {s.n}
                </span>
                <h3 className="mt-4 text-[16px] font-semibold text-cream-50">{s.t}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-400">{s.d}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Button to="/artisan/voice" size="md" variant="accent">
              Try the voice studio <ArrowRight className="size-4" />
            </Button>
            <Button to="/artisan" size="md" className="!bg-ink-700 !text-cream-100 hover:!bg-ink-600">
              Open artisan console
            </Button>
          </div>
        </div>
      </section>

      {/* ──────────────────────────  FEATURED  ──────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 lg:px-8 py-16 lg:py-20">
        <SectionTitle
          eyebrow="From the marketplace"
          title="Crafts moving right now"
          sub="Each listing carries the artisan's own story, a verified trust score and a direct line for bulk enquiries."
          right={<Button to="/marketplace" variant="outline" size="sm">View all 1,284 <ArrowRight className="size-3.5" /></Button>}
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p, i) => {
            const a = ARTISANS.find((x) => x.id === p.artisanId)!;
            return (
              <Link key={p.id} to={`/product/${p.id}`}
                    className="group animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
                <Card className="overflow-hidden h-full hover:shadow-lift hover:-translate-y-1 transition-all">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <CraftArt motif={p.motif} seed={i} className="size-full transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute left-3 top-3">
                      <Badge tone="ink" className="!bg-ink-900/85 backdrop-blur">Trending</Badge>
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-ink-900 group-hover:text-clay-600 transition-colors">
                      {p.title}
                    </h3>
                    <div className="mt-2.5 flex items-center gap-2">
                      <ArtisanAvatar motif={a.motif} name={a.name} className="size-6" />
                      <span className="truncate text-[12px] text-mud-500">{a.name} · {a.state}</span>
                    </div>
                    <div className="mt-3.5 flex items-end justify-between">
                      <span className="font-display text-[19px] font-600 text-ink-900">{inr(p.price)}</span>
                      <span className="flex items-center gap-1.5">
                        <Stars value={p.rating} size={12} />
                        <span className="text-[11px] text-mud-400 tabular-nums">{p.rating}</span>
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ────────────────────────────  IMPACT  ──────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 lg:px-8 pb-16 lg:pb-20">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="relative overflow-hidden p-8 lg:p-10">
            <div className="absolute inset-0 motif-grid opacity-50" />
            <div className="relative">
              <Quote className="size-8 text-clay-300" />
              <blockquote className="mt-5 font-display text-[21px] lg:text-[25px] leading-[1.45] font-500 tracking-tight text-ink-900">
                “Pehle main sirf haat mein bech pata tha. Ab meri tokri Bengaluru tak jaati hai —
                aur log meri kahani padh kar order karte hain.”
              </blockquote>
              <p className="mt-4 text-[14px] text-mud-500 leading-relaxed">
                Earlier I could only sell at the weekly market. Now my basket travels to Bengaluru —
                and people order after reading my story.
              </p>
              <div className="mt-7 flex items-center gap-3.5">
                <ArtisanAvatar motif="bamboo" name="Sukhram Mahato" className="size-12" />
                <div>
                  <p className="text-[14px] font-semibold text-ink-900">Sukhram Mahato</p>
                  <p className="text-[12px] text-mud-400">7th-generation bamboo weaver · Bariyatu, Jharkhand</p>
                </div>
              </div>
            </div>
          </Card>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {[
              { i: IndianRupee, k: '+41%', v: 'Average income lift', d: 'from AI price guidance', tone: 'text-leaf-500 bg-leaf-100' },
              { i: TrendingUp,  k: '8,412', v: 'Monthly listing views', d: 'per active artisan', tone: 'text-clay-500 bg-clay-50' },
              { i: Users,       k: '3', v: 'Buyer segments', d: 'B2B · agencies · consumers', tone: 'text-ink-700 bg-cream-200' },
              { i: ShieldCheck, k: '94', v: 'Median trust score', d: 'across verified artisans', tone: 'text-marigold-600 bg-marigold-100' },
            ].map((s) => (
              <Card key={s.v} className="p-5">
                <span className={`grid size-10 place-items-center rounded-xl ${s.tone}`}><s.i className="size-[18px]" /></span>
                <p className="mt-4 font-display text-[30px] font-600 leading-none text-ink-900 tabular-nums">{s.k}</p>
                <p className="mt-2 text-[13.5px] font-semibold text-ink-800">{s.v}</p>
                <p className="text-[12px] text-mud-400">{s.d}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────  CATEGORY STRIP  ─────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 lg:px-8 pb-20">
        <SectionTitle eyebrow="Shop by craft" title="Nine living traditions" />
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
          {CATEGORIES.filter((c) => c.id !== 'all').map((c, i) => (
            <Link key={c.id} to={`/marketplace?cat=${c.id}`} className="group">
              <Card className="overflow-hidden hover:shadow-lift hover:-translate-y-1 transition-all">
                <CraftArt motif={c.motif} seed={i + 3} className="aspect-square w-full" />
                <div className="px-3 py-2.5">
                  <p className="text-[13px] font-semibold text-ink-900 group-hover:text-clay-600 transition-colors">{c.label}</p>
                  <p className="text-[11px] text-mud-400 tabular-nums">{c.count} items</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
