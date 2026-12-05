import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Star, Check, Heart, Sparkles, Loader2 } from 'lucide-react';
import { Card, Badge, Button, Field, inputCls, useToast, inr } from '../../components/ui';
import { CraftArt, ArtisanAvatar } from '../../components/CraftArt';
import { artisanById } from '../../lib/registry';
import { useStore } from '../../lib/store';

const LABELS = ['', 'Disappointing', 'Below expectations', 'Good', 'Very good', 'Exceptional'];

const TAGS = [
  'Well made', 'As described', 'Sturdy', 'Beautiful finish', 'Fast delivery',
  'Great communication', 'Loved the story', 'Worth the price', 'Would order again',
];

export default function Rating() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { orders, products, rateOrder } = useStore();

  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [trustAfter, setTrustAfter] = useState<number | null>(null);

  const o = orders.find((x) => x.id === id);
  if (!o) return <Navigate to="/orders" replace />;
  const p = products.find((x) => x.id === o.productId)!;
  const a = artisanById(p.artisanId);

  const shown = hover || stars;

  const submit = async () => {
    setSaving(true);
    try {
      await rateOrder(o.id, { stars, text: text.trim(), tags: picked });
      // Read the artisan back after the write — the trust score the confirmation
      // screen shows is the score the server actually recorded.
      setTrustAfter(artisanById(p.artisanId).trustScore);
      setDone(true);
      toast('Thank you — your rating supports the artisan');
      setTimeout(() => nav(`/orders/${o.id}`), 1800);
    } catch (err) {
      toast(`Could not save your rating: ${(err as Error).message}`);
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <span className="mx-auto grid size-20 place-items-center rounded-3xl bg-leaf-500 shadow-lift animate-rise">
          <Check className="size-10 text-white" strokeWidth={2.5} />
        </span>
        <h1 className="mt-7 font-display text-[30px] font-600 tracking-tight text-ink-900">Thank you</h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-mud-500">
          Your {stars}-star rating has been added to {a.name}'s trust score. Reviews like yours are what
          let buyers order from an artisan they have never met.
        </p>
        <div className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-marigold-100 px-5 py-3">
          <Sparkles className="size-4 text-marigold-600" />
          <span className="text-[13px] font-semibold text-marigold-600">
            {a.name.split(' ')[0]}'s trust score is now {trustAfter ?? a.trustScore}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-5 lg:px-8 py-6 lg:py-9">
      <Link to={`/orders/${o.id}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-mud-500 hover:text-ink-800 transition">
        <ArrowLeft className="size-4" /> Back to order
      </Link>

      <div className="mt-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-clay-500">Rate your order</p>
        <h1 className="mt-1.5 font-display text-[30px] font-600 tracking-tight text-ink-900">
          How was it?
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-mud-500">
          Your rating directly changes {a.name.split(' ')[0]}'s trust score and how often their work
          appears to other buyers.
        </p>
      </div>

      {/* Product */}
      <Card className="mt-6 flex gap-4 p-4">
        <div className="size-20 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
          <CraftArt motif={p.motif} seed={3} className="size-full" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink-900">{p.title}</h2>
          <div className="mt-2 flex items-center gap-2">
            <ArtisanAvatar motif={a.motif} name={a.name} className="size-5" />
            <span className="truncate text-[12px] text-mud-400">{a.name} · {a.village}</span>
          </div>
          <p className="mt-1.5 text-[12px] text-mud-400">
            #{o.id} · {o.qty} {o.qty === 1 ? 'unit' : 'units'} · {inr(o.total)}
          </p>
        </div>
      </Card>

      {/* Stars */}
      <Card className="mt-5 p-8 text-center">
        <div className="flex justify-center gap-2" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => setStars(n)}
              onMouseEnter={() => setHover(n)}
              className="cursor-pointer transition-transform duration-150 hover:scale-115 active:scale-95"
              style={{ transform: shown >= n ? 'scale(1.08)' : undefined }}
              aria-label={`${n} stars`}
            >
              <Star className={`size-11 transition-colors ${
                shown >= n ? 'fill-marigold-500 text-marigold-500' : 'fill-cream-200 text-cream-300'
              }`} />
            </button>
          ))}
        </div>
        <p className={`mt-5 font-display text-[19px] font-600 transition-colors ${shown ? 'text-ink-900' : 'text-mud-400'}`}>
          {shown ? LABELS[shown] : 'Tap a star to rate'}
        </p>
      </Card>

      {stars > 0 && (
        <div className="animate-rise space-y-5">
          <Card className="mt-5 p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">What stood out?</p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {TAGS.map((t) => {
                const on = picked.includes(t);
                return (
                  <button key={t}
                          onClick={() => setPicked((x) => on ? x.filter((y) => y !== t) : [...x, t])}
                          className={`rounded-full px-3.5 py-2 text-[12.5px] font-semibold ring-1 transition cursor-pointer ${
                            on ? 'bg-leaf-500 text-white ring-leaf-500' : 'bg-white text-mud-500 ring-cream-300 hover:ring-cream-400'
                          }`}>
                    {on && <Check className="mr-1 inline size-3" strokeWidth={3} />}{t}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-6">
            <Field label="Write a review" hint="Optional — but reviews with a few sentences help other buyers the most">
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4}
                        placeholder="Tell other buyers what you thought of the craftsmanship, the finish and the delivery…"
                        className={`${inputCls} resize-none leading-relaxed`} />
            </Field>
          </Card>

          <Card className="flex items-start gap-3 p-5">
            <Heart className="mt-0.5 size-4 shrink-0 fill-clay-500 text-clay-500" />
            <p className="text-[12.5px] leading-relaxed text-mud-500">
              A five-star rating adds roughly 2 points to an artisan's trust score. Artisans above 80
              become eligible for bulk B2B orders and government exhibition support.
            </p>
          </Card>

          <Button onClick={submit} variant="accent" size="lg" full disabled={saving}>
            {saving
              ? <><Loader2 className="size-4 animate-spin" /> Saving…</>
              : <>Submit rating <Badge tone="ink" className="!bg-white/20 !text-white !ring-white/20">{stars}.0</Badge></>}
          </Button>
        </div>
      )}
    </div>
  );
}
