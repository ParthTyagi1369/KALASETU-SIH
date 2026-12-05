import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox, Clock, MapPin, Send, Check, X, Package, Truck, ArrowRight, Phone, Star,
  ChevronRight,
} from 'lucide-react';
import { PageHead, PageBody } from '../../components/PageHead';
import { Card, Badge, Button, Tabs, Field, inputCls, useToast, Stars, Empty, inr } from '../../components/ui';
import { CraftArt } from '../../components/CraftArt';
import { useStore } from '../../lib/store';
import { productById } from '../../lib/registry';
import type { Enquiry, Order } from '../../data/types';

const ENQ_TONE: Record<Enquiry['status'], 'clay' | 'gold' | 'leaf' | 'neutral'> = {
  new: 'clay', quoted: 'gold', accepted: 'leaf', declined: 'neutral',
};

const STAGE_TONE: Record<Order['stage'], 'neutral' | 'sky' | 'gold' | 'leaf'> = {
  placed: 'neutral', verified: 'sky', packed: 'sky', transit: 'gold', delivered: 'leaf',
};

export default function Orders() {
  const { enquiries, orders, setEnquiryStatus, advanceOrder } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState<'enquiries' | 'orders'>('enquiries');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [quote, setQuote] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const sendQuote = async (e: Enquiry) => {
    setBusy(e.id);
    try {
      await setEnquiryStatus(e.id, 'quoted', `₹${quote} — ${note}`.trim());
      setReplyTo(null); setQuote(''); setNote('');
      toast(`Quote sent to ${e.company ?? e.buyer}`);
    } finally {
      setBusy(null);
    }
  };

  /** Hands the order to its next stage — the state hub's job in the real flow. */
  const advance = async (orderId: string) => {
    setBusy(orderId);
    try {
      await advanceOrder(orderId);
      toast('Order moved to the next stage');
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHead
        eyebrow="Buyer pipeline"
        title="Orders & Enquiries"
        sub="Bulk buyers, retailers and consumers reach you directly. Every enquiry carries the quantity, the budget and the buyer's own words — reply with a quote in one step."
      />

      <PageBody className="space-y-6">
        <Tabs
          tabs={[
            { id: 'enquiries', label: 'Enquiries', count: enquiries.filter((e) => e.status === 'new').length },
            { id: 'orders', label: 'Orders', count: orders.length },
          ]}
          value={tab} onChange={setTab}
        />

        {/* ── ENQUIRIES ── */}
        {tab === 'enquiries' && (
          enquiries.length === 0 ? (
            <Empty icon={<Inbox className="size-6" />} title="No enquiries yet" sub="Publish more listings to appear in buyer search." />
          ) : (
            <div className="space-y-4">
              {enquiries.map((e, i) => {
                const p = productById(e.productId);
                if (!p) return null;
                const perUnit = Math.round(e.budget / e.qty);
                return (
                  <Card key={e.id} className="overflow-hidden animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
                    <div className="p-5">
                      <div className="flex flex-col gap-4 sm:flex-row">
                        <div className="size-16 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
                          <CraftArt motif={p.motif} seed={i} className="size-full" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[15px] font-semibold text-ink-900">{e.company ?? e.buyer}</span>
                            <Badge tone={e.buyerType === 'B2B' ? 'sky' : 'neutral'}>{e.buyerType}</Badge>
                            <Badge tone={ENQ_TONE[e.status]}>
                              {e.status === 'new' ? 'New' : e.status === 'quoted' ? 'Quote sent' : e.status === 'accepted' ? 'Accepted' : 'Declined'}
                            </Badge>
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-mud-400">
                            {e.company && <span>{e.buyer}</span>}
                            <span className="flex items-center gap-1"><MapPin className="size-3" />{e.city}</span>
                            <span className="flex items-center gap-1"><Clock className="size-3" />{e.at}</span>
                          </p>
                          <p className="mt-3 rounded-xl bg-cream-100 p-3.5 text-[13px] leading-relaxed text-ink-800 ring-1 ring-cream-200">
                            “{e.message}”
                          </p>
                          <p className="mt-2 text-[12px] text-mud-400">
                            Enquiry on <Link to={`/product/${p.id}`} className="font-semibold text-clay-500 hover:text-clay-600">{p.title}</Link>
                          </p>
                        </div>

                        <div className="shrink-0 sm:w-40 sm:border-l sm:border-cream-200 sm:pl-5">
                          <dl className="space-y-3">
                            {[
                              ['Quantity', `${e.qty} units`],
                              ['Budget', inr(e.budget)],
                              ['Per unit', inr(perUnit)],
                            ].map(([k, v]) => (
                              <div key={k}>
                                <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-mud-400">{k}</dt>
                                <dd className="mt-0.5 text-[14px] font-bold text-ink-900 tabular-nums">{v}</dd>
                              </div>
                            ))}
                          </dl>
                          <p className={`mt-3 rounded-lg px-2.5 py-1.5 text-center text-[11px] font-semibold ${
                            perUnit >= p.bulkPrice ? 'bg-leaf-100 text-leaf-600' : 'bg-clay-50 text-clay-600'
                          }`}>
                            {perUnit >= p.bulkPrice ? 'Above your bulk price' : `Below bulk (${inr(p.bulkPrice)})`}
                          </p>
                        </div>
                      </div>

                      {e.status === 'new' && (
                        <div className="mt-4 flex flex-wrap gap-2.5 border-t border-cream-200 pt-4">
                          <Button size="sm" variant="accent" onClick={() => {
                            setReplyTo(replyTo === e.id ? null : e.id);
                            setQuote(String(e.qty * p.bulkPrice));
                            setNote(`We can fulfil ${e.qty} units in ${p.leadTimeDays + 6} days through our cluster. Custom labelling is possible at no extra cost. Payment 30% advance, balance on dispatch.`);
                          }}>
                            <Send className="size-3.5" /> Send quote
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => toast(`Calling ${e.buyer}`)}>
                            <Phone className="size-3.5" /> Call buyer
                          </Button>
                          <Button size="sm" variant="ghost" disabled={busy === e.id}
                                  onClick={() => { void setEnquiryStatus(e.id, 'declined'); toast('Enquiry declined'); }}>
                            <X className="size-3.5" /> Decline
                          </Button>
                        </div>
                      )}
                    </div>

                    {replyTo === e.id && (
                      <div className="border-t border-cream-200 bg-cream-50 p-5">
                        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                          <Field label="Your quote (₹)" hint={`${inr(p.bulkPrice)} × ${e.qty} suggested`}>
                            <input value={quote} onChange={(ev) => setQuote(ev.target.value)} className={inputCls} />
                          </Field>
                          <Field label="Message to buyer">
                            <textarea
                              rows={3} className={`${inputCls} resize-none`}
                              value={note}
                              onChange={(ev) => setNote(ev.target.value)}
                              placeholder={`We can fulfil ${e.qty} units in ${p.leadTimeDays + 6} days through our cluster.`}
                            />
                          </Field>
                        </div>
                        <div className="mt-4 flex gap-2.5">
                          <Button size="sm" variant="accent" disabled={busy === e.id}
                                  onClick={() => void sendQuote(e)}>
                            <Check className="size-3.5" /> {busy === e.id ? 'Sending…' : 'Send quote'}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setReplyTo(null)}>Cancel</Button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )
        )}

        {/* ── ORDERS ── */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.map((o, i) => {
              const p = productById(o.productId);
              if (!p) return null;
              const doneCount = o.timeline.filter((t) => t.done).length;
              return (
                <Card key={o.id} className="p-5 animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="size-16 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
                      <CraftArt motif={p.motif} seed={i + 2} className="size-full" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[12px] font-semibold text-mud-500">#{o.id}</span>
                        <Badge tone={STAGE_TONE[o.stage]}>
                          {o.stage === 'transit' ? <Truck className="size-3" /> : <Package className="size-3" />}
                          {o.timeline.find((t) => t.stage === o.stage)?.label}
                        </Badge>
                        <Badge tone="neutral">{o.channel}</Badge>
                        {o.rated && <Badge tone="gold"><Star className="size-3 fill-current" /> {o.rated}.0</Badge>}
                      </div>
                      <h3 className="mt-2 text-[14.5px] font-semibold leading-snug text-ink-900">{p.title}</h3>
                      <p className="mt-1 text-[12px] text-mud-400">
                        {o.buyer} · {o.buyerCity} · placed {o.placedOn}
                      </p>

                      <div className="mt-3 flex items-center gap-2">
                        <div className="flex-1 max-w-56">
                          <div className="flex gap-1">
                            {o.timeline.map((t, k) => (
                              <span key={k} className={`h-1.5 flex-1 rounded-full ${t.done ? 'bg-leaf-500' : 'bg-cream-300'}`} />
                            ))}
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-mud-400 tabular-nums">{doneCount}/5</span>
                      </div>
                    </div>

                    <div className="shrink-0 sm:text-right">
                      <p className="font-display text-[20px] font-600 text-ink-900">{inr(o.total)}</p>
                      <p className="text-[11.5px] text-mud-400">{o.qty} units · ETA {o.eta}</p>
                      <Link to={`/orders/${o.id}`}
                            className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-clay-500 hover:text-clay-600">
                        Track order <ArrowRight className="size-3" />
                      </Link>
                      {o.stage !== 'delivered' && (
                        <Button size="sm" variant="outline" className="mt-2.5"
                                disabled={busy === o.id}
                                onClick={() => void advance(o.id)}>
                          {busy === o.id ? 'Updating…' : <>Advance stage <ChevronRight className="size-3.5" /></>}
                        </Button>
                      )}
                    </div>
                  </div>

                  {o.rated && (
                    <div className="mt-4 flex items-center gap-2.5 border-t border-cream-200 pt-3.5">
                      <Stars value={o.rated} size={14} />
                      <span className="text-[12px] text-mud-500">
                        Rated {o.rated}.0 by {o.buyer} — this lifted your trust score by 2 points.
                      </span>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </PageBody>
    </>
  );
}
