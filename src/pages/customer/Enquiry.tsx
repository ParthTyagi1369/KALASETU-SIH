import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Minus, Plus, Send, ShieldCheck, Clock, Award, Truck, Check, Building2, User,
  Loader2,
} from 'lucide-react';
import { Card, Badge, Button, Field, inputCls, useToast, inr } from '../../components/ui';
import { CraftArt, ArtisanAvatar } from '../../components/CraftArt';
import { artisanById } from '../../lib/registry';
import { useStore } from '../../lib/store';
import { api, type Quote } from '../../lib/api';
import type { Order } from '../../data/types';

type Mode = 'retail' | 'bulk';

const B2B_BENEFITS = [
  { i: ShieldCheck, t: 'Verified artisans',  d: 'Every seller cleared by a state craft hub' },
  { i: Clock,       t: 'Fast response',      d: 'Quotes returned within 24 hours' },
  { i: Award,       t: 'Best quotes',        d: 'Cluster-level pricing on volume' },
  { i: Truck,       t: 'Support you can trust', d: 'Government logistics, insured in transit' },
];

export default function Enquiry() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { products, placeOrder } = useStore();

  const p = products.find((x) => x.id === id);
  const [mode, setMode] = useState<Mode>('bulk');
  const [qty, setQty] = useState(50);
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);

  const channel: Order['channel'] = mode === 'bulk' ? 'Bulk B2B' : 'Retail';

  /**
   * The server prices the order — the same code path that runs on submit — so
   * the total shown here is the total that gets charged, not a parallel
   * client-side calculation that could drift.
   */
  useEffect(() => {
    if (!p) return;
    let live = true;
    const handle = window.setTimeout(() => {
      api.orders.quote({ productId: p.id, qty, channel })
        .then((next) => { if (live) setQuote(next); })
        .catch(() => undefined);
    }, 220);   // debounce the quantity stepper
    return () => { live = false; window.clearTimeout(handle); };
  }, [p, qty, channel]);

  if (!p) return <Navigate to="/marketplace" replace />;
  const a = artisanById(p.artisanId);

  // Local arithmetic mirrors the server so the panel is never blank while the
  // quote is in flight; `quote` wins the moment it lands.
  const localBulk = mode === 'bulk' && qty >= p.bulkMinQty;
  const isBulk = quote?.isBulk ?? localBulk;
  const unit = quote?.unit ?? (localBulk ? p.bulkPrice : p.price);
  const subtotal = quote?.subtotal ?? unit * qty;
  const saved = quote?.saved ?? (localBulk ? (p.price - p.bulkPrice) * qty : 0);
  const gst = quote?.gst ?? Math.round(subtotal * 0.12);
  const total = quote?.total ?? subtotal + gst;
  const lead = quote?.leadTimeDays ?? p.leadTimeDays + (qty > 100 ? 12 : qty > 40 ? 6 : 0);

  const setMode2 = (m: Mode) => { setMode(m); setQty(m === 'bulk' ? Math.max(p.bulkMinQty, p.moq) : 1); };

  const submit = async () => {
    setSending(true);
    try {
      const order = await placeOrder({
        productId: p.id,
        qty,
        channel,
        message: msg.trim() || undefined,
      });
      setSent(true);
      toast('Enquiry sent to the state hub');
      setTimeout(() => nav(`/orders/${order.id}`), 1200);
    } catch (err) {
      toast(`Could not send: ${(err as Error).message}`);
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 lg:px-8 py-6 lg:py-9">
      <Link to={`/product/${p.id}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-mud-500 hover:text-ink-800 transition">
        <ArrowLeft className="size-4" /> Back to product
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_400px]">
        {/* ── Form ── */}
        <div className="space-y-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-clay-500">Send enquiry · request quote</p>
            <h1 className="mt-1.5 font-display text-[30px] lg:text-[34px] font-600 tracking-tight text-ink-900">
              Tell the artisan what you need
            </h1>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-mud-500">
              Your enquiry goes to the {a.state} state hub, which routes it to {a.name.split(' ')[0]} and,
              for large volumes, to other verified artisans in the {a.cluster} who can share the order.
            </p>
          </div>

          {/* Mode toggle */}
          <Card className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Order type</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {([
                ['retail', User, 'Retail', 'Buy 1–' + (p.bulkMinQty - 1) + ' units at listed price'],
                ['bulk', Building2, 'Bulk / B2B', `${p.bulkMinQty}+ units at ${inr(p.bulkPrice)} each`],
              ] as [Mode, typeof User, string, string][]).map(([m, I, t, d]) => (
                <button key={m} onClick={() => setMode2(m)}
                        className={`rounded-xl p-4 text-left ring-1 transition-all cursor-pointer ${
                          mode === m ? 'bg-ink-900 ring-ink-900' : 'bg-cream-50 ring-cream-300 hover:ring-cream-400'
                        }`}>
                  <div className="flex items-center gap-2">
                    <I className={`size-4 ${mode === m ? 'text-marigold-500' : 'text-mud-400'}`} />
                    <span className={`text-[14px] font-semibold ${mode === m ? 'text-cream-50' : 'text-ink-900'}`}>{t}</span>
                    {mode === m && <Check className="ml-auto size-4 text-leaf-500" strokeWidth={3} />}
                  </div>
                  <p className={`mt-1.5 text-[11.5px] leading-relaxed ${mode === m ? 'text-ink-400' : 'text-mud-400'}`}>{d}</p>
                </button>
              ))}
            </div>
          </Card>

          {/* Quantity */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Total quantity</p>
                <p className="mt-1 text-[12.5px] text-mud-500">
                  {isBulk ? `Bulk pricing applied at ${inr(p.bulkPrice)} per unit` : `${p.bulkMinQty - qty > 0 ? `Add ${p.bulkMinQty - qty} more for bulk pricing` : 'Listed retail price'}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setQty((q) => Math.max(1, q - (mode === 'bulk' ? 10 : 1)))}
                        className="grid size-11 place-items-center rounded-xl bg-cream-100 text-ink-800 ring-1 ring-cream-300 transition hover:bg-cream-200 cursor-pointer">
                  <Minus className="size-4" />
                </button>
                <input value={qty} onChange={(e) => setQty(Math.max(1, +e.target.value || 1))}
                       className="h-11 w-24 rounded-xl bg-cream-50 text-center text-[18px] font-bold text-ink-900 tabular-nums ring-1 ring-cream-300 focus:outline-none focus:ring-2 focus:ring-ink-600" />
                <button onClick={() => setQty((q) => q + (mode === 'bulk' ? 10 : 1))}
                        className="grid size-11 place-items-center rounded-xl bg-ink-800 text-cream-50 transition hover:bg-ink-900 cursor-pointer">
                  <Plus className="size-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {(mode === 'bulk' ? [50, 100, 250, 500] : [1, 2, 3, 5]).map((n) => (
                <button key={n} onClick={() => setQty(n)}
                        className={`rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold ring-1 transition cursor-pointer ${
                          qty === n ? 'bg-clay-500 text-white ring-clay-500' : 'bg-white text-mud-500 ring-cream-300 hover:ring-cream-400'
                        }`}>
                  {n} units
                </button>
              ))}
            </div>

            {qty > p.stock && (
              <p className="mt-4 rounded-xl bg-marigold-100 px-4 py-3 text-[12.5px] leading-relaxed text-marigold-600">
                Only {p.stock} units are in stock. {a.cluster} can collaborate to fulfil {qty} units —
                expect a {lead} day lead time.
              </p>
            )}
          </Card>

          {/* Message */}
          <Card className="p-5">
            <Field label="Your message" hint={`${msg.length}/500 · mention customisation, deadlines or labelling needs`}>
              <textarea
                value={msg} onChange={(e) => setMsg(e.target.value.slice(0, 500))} rows={4}
                placeholder="Please share price, lead time and customization options."
                className={`${inputCls} resize-none leading-relaxed`}
              />
            </Field>
            <div className="mt-3 flex flex-wrap gap-2">
              {['Custom labelling?', 'Need by Diwali', 'Send a sample first', 'Annual contract'].map((s) => (
                <button key={s} onClick={() => setMsg((m) => (m ? `${m} ${s}` : s))}
                        className="rounded-full bg-cream-100 px-3 py-1.5 text-[12px] font-medium text-mud-500 ring-1 ring-cream-200 hover:text-ink-800 hover:ring-cream-400 transition cursor-pointer">
                  + {s}
                </button>
              ))}
            </div>
          </Card>

          {/* Benefits */}
          <div className="grid gap-3 sm:grid-cols-4">
            {B2B_BENEFITS.map((b) => (
              <Card key={b.t} className="p-4">
                <b.i className="size-4 text-leaf-500" />
                <p className="mt-2.5 text-[12.5px] font-semibold text-ink-900">{b.t}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-mud-400">{b.d}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* ── Summary ── */}
        <div className="lg:sticky lg:top-24 lg:self-start space-y-5">
          <Card className="overflow-hidden">
            <div className="flex gap-4 border-b border-cream-200 p-4">
              <div className="size-20 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
                <CraftArt motif={p.motif} seed={1} className="size-full" />
              </div>
              <div className="min-w-0">
                <h3 className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink-900">{p.title}</h3>
                <div className="mt-2 flex items-center gap-2">
                  <ArtisanAvatar motif={a.motif} name={a.name} className="size-5" />
                  <span className="truncate text-[11.5px] text-mud-400">{a.name}</span>
                </div>
                <Badge tone={isBulk ? 'leaf' : 'neutral'} className="mt-2">
                  {isBulk ? 'Bulk pricing' : 'Retail pricing'}
                </Badge>
              </div>
            </div>

            <dl className="space-y-2.5 p-5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-mud-500">{inr(unit)} × {qty} units</dt>
                <dd className="font-semibold text-ink-900 tabular-nums">{inr(subtotal)}</dd>
              </div>
              {saved > 0 && (
                <div className="flex justify-between text-leaf-600">
                  <dt>Bulk saving</dt>
                  <dd className="font-semibold tabular-nums">− {inr(saved)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-mud-500">GST (12%)</dt>
                <dd className="font-semibold text-ink-900 tabular-nums">{inr(gst)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mud-500">Delivery</dt>
                <dd className="font-semibold text-leaf-600">Free</dd>
              </div>
              <div className="flex items-end justify-between border-t border-cream-200 pt-3.5">
                <dt className="text-[13px] font-semibold text-ink-900">Estimated total</dt>
                <dd className="font-display text-[26px] font-600 leading-none text-ink-900 tabular-nums">{inr(total)}</dd>
              </div>
            </dl>

            <div className="border-t border-cream-200 bg-cream-50 px-5 py-4">
              <div className="flex justify-between text-[12px]">
                <span className="text-mud-400">Estimated lead time</span>
                <span className="font-semibold text-ink-900">{lead} days</span>
              </div>
              <div className="mt-1.5 flex justify-between text-[12px]">
                <span className="text-mud-400">Fulfilled through</span>
                <span className="font-semibold text-ink-900">{a.state} hub</span>
              </div>
            </div>

            <div className="p-5 pt-0">
              <Button onClick={submit} disabled={sent || sending} variant="accent" size="lg" full className="mt-5">
                {sent ? <><Check className="size-4" /> Enquiry sent</>
                  : sending ? <><Loader2 className="size-4 animate-spin" /> Sending…</>
                  : <><Send className="size-4" /> Send Enquiry</>}
              </Button>
              <p className="mt-3 text-center text-[11.5px] leading-relaxed text-mud-400">
                No payment now. You will receive a quote before confirming.
              </p>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">What happens next</p>
            <ol className="mt-3.5 space-y-3">
              {[
                'Your enquiry reaches the state craft hub',
                'The hub routes it to the artisan and cluster',
                'You receive a quote within 24 hours',
                'Confirm to place the order and start tracking',
              ].map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-cream-200 text-[10.5px] font-bold text-mud-600">{i + 1}</span>
                  <span className="text-[12.5px] leading-relaxed text-mud-500">{s}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
