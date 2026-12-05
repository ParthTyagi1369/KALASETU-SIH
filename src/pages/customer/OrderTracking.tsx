import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Phone, MessageCircle, MapPin, Package, ShieldCheck, Truck, Home, Check, Star,
} from 'lucide-react';
import { Card, Badge, Button, Stars, useToast, inr } from '../../components/ui';
import { CraftArt, ArtisanAvatar } from '../../components/CraftArt';
import { artisanById } from '../../lib/registry';
import { useStore } from '../../lib/store';
import type { OrderStage } from '../../data/types';

const STAGE_ICON: Record<OrderStage, typeof Package> = {
  placed: Package, verified: ShieldCheck, packed: Package, transit: Truck, delivered: Home,
};

export default function OrderTracking() {
  const { id } = useParams();
  const toast = useToast();
  const { orders, products } = useStore();

  const o = orders.find((x) => x.id === id);
  if (!o) return <Navigate to="/orders" replace />;

  const p = products.find((x) => x.id === o.productId)!;
  const a = artisanById(p.artisanId);
  const activeIdx = o.timeline.findIndex((t) => t.stage === o.stage);

  return (
    <div className="mx-auto max-w-5xl px-5 lg:px-8 py-6 lg:py-9">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-mud-500 hover:text-ink-800 transition">
        <ArrowLeft className="size-4" /> All orders
      </Link>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-clay-500">Order tracking</p>
          <h1 className="mt-1.5 font-display text-[30px] font-600 tracking-tight text-ink-900">#{o.id}</h1>
          <p className="mt-1.5 text-[13px] text-mud-500">
            Placed {o.placedOn} · {o.channel} · {o.qty} {o.qty === 1 ? 'unit' : 'units'}
          </p>
        </div>
        <div className="text-right">
          <Badge tone={o.stage === 'delivered' ? 'leaf' : 'gold'} className="!text-[12px] !px-3 !py-1.5">
            {o.stage === 'delivered' ? <Check className="size-3.5" /> : <Truck className="size-3.5" />}
            {o.timeline[activeIdx]?.label}
          </Badge>
          <p className="mt-2 font-display text-[24px] font-600 text-ink-900">{inr(o.total)}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Timeline */}
        <Card className="p-6 lg:p-8">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Journey of your order</h2>

          <ol className="relative mt-7">
            {o.timeline.map((t, i) => {
              const Icon = STAGE_ICON[t.stage];
              const isActive = i === activeIdx;
              const last = i === o.timeline.length - 1;
              return (
                <li key={t.stage} className="relative flex gap-5 pb-9 last:pb-0">
                  {!last && (
                    <span className={`absolute left-[21px] top-11 h-[calc(100%-14px)] w-0.5 ${
                      o.timeline[i + 1].done ? 'bg-leaf-500' : 'bg-cream-300'
                    }`} />
                  )}

                  <span className={`relative z-10 grid size-11 shrink-0 place-items-center rounded-full transition-all ${
                    t.done ? 'bg-leaf-500' : 'bg-cream-200 ring-1 ring-cream-300'
                  }`}>
                    {isActive && <span className="absolute inset-0 rounded-full bg-leaf-500 animate-pulse-ring" />}
                    <Icon className={`relative size-[18px] ${t.done ? 'text-white' : 'text-mud-400'}`} />
                  </span>

                  <div className="min-w-0 flex-1 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className={`text-[15px] font-semibold ${t.done ? 'text-ink-900' : 'text-mud-400'}`}>{t.label}</p>
                      {isActive && <Badge tone="leaf">Current</Badge>}
                    </div>
                    <p className={`mt-1 text-[12.5px] leading-relaxed ${t.done ? 'text-mud-500' : 'text-mud-400'}`}>{t.sub}</p>
                    <p className={`mt-1.5 text-[12px] font-medium tabular-nums ${t.done ? 'text-leaf-600' : 'text-mud-400'}`}>{t.at}</p>

                    {isActive && t.stage === 'transit' && (
                      <Card className="mt-3.5 !bg-cream-50 p-4">
                        <div className="flex items-center gap-3">
                          <MapPin className="size-4 shrink-0 text-clay-500" />
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-semibold text-ink-900">Currently near Nagpur, Maharashtra</p>
                            <p className="text-[11.5px] text-mud-400">{o.courier} · last scan 4 hours ago</p>
                          </div>
                        </div>
                        <div className="mt-3.5 flex items-center gap-2">
                          {['Ranchi', 'Nagpur', 'Bengaluru'].map((c, k) => (
                            <div key={c} className="flex flex-1 items-center gap-2">
                              <div className={`flex-1 rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold ${
                                k <= 1 ? 'bg-leaf-100 text-leaf-600' : 'bg-cream-200 text-mud-400'
                              }`}>{c}</div>
                              {k < 2 && <span className={`h-0.5 w-4 rounded ${k === 0 ? 'bg-leaf-500' : 'bg-cream-300'}`} />}
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="mt-2 rounded-xl bg-cream-100 p-4 ring-1 ring-cream-200">
            <p className="text-[12.5px] leading-relaxed text-mud-500">
              <b className="text-ink-900">Expected delivery {o.eta}.</b> Your order was verified for
              authenticity at the {o.hub} and sealed with a tamper-proof craft tag before dispatch.
            </p>
          </div>

          {o.stage === 'delivered' && !o.rated && (
            <Button to={`/orders/${o.id}/rate`} variant="accent" size="lg" full className="mt-5">
              <Star className="size-4" /> Rate this order
            </Button>
          )}
          {o.rated && (
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-marigold-100 px-4 py-3.5">
              <Stars value={o.rated} />
              <span className="text-[12.5px] font-semibold text-marigold-600">
                You rated this order {o.rated}.0 — thank you for supporting {a.name.split(' ')[0]}.
              </span>
            </div>
          )}
        </Card>

        {/* Sidebar */}
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="flex gap-4 p-4">
              <div className="size-20 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
                <CraftArt motif={p.motif} seed={2} className="size-full" />
              </div>
              <div className="min-w-0">
                <Link to={`/product/${p.id}`} className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink-900 hover:text-clay-600">
                  {p.title}
                </Link>
                <p className="mt-1.5 text-[12px] text-mud-400">{o.qty} × {inr(Math.round(o.total / o.qty))}</p>
                <p className="mt-1 font-display text-[17px] font-600 text-ink-900">{inr(o.total)}</p>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Made by</p>
            <div className="mt-3.5 flex items-center gap-3">
              <ArtisanAvatar motif={a.motif} name={a.name} className="size-11" />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold text-ink-900">{a.name}</p>
                <p className="truncate text-[11.5px] text-mud-400">{a.village}, {a.state}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Button size="sm" variant="outline" onClick={() => toast(`Calling ${a.name.split(' ')[0]}`)}>
                <Phone className="size-3.5" /> Call
              </Button>
              <Button size="sm" variant="dark" onClick={() => toast('Opening WhatsApp')}>
                <MessageCircle className="size-3.5" /> WhatsApp
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">Delivery details</p>
            <dl className="mt-3.5 space-y-3 text-[12.5px]">
              {[
                ['Hub', o.hub],
                ['Carrier', o.courier],
                ['Ship to', o.buyerCity],
                ['Channel', o.channel],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="shrink-0 text-mud-400">{k}</dt>
                  <dd className="text-right font-medium text-ink-900">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-5">
            <p className="text-[12.5px] leading-relaxed text-mud-500">
              Need help with this order?{' '}
              <button onClick={() => toast('Support ticket opened')} className="font-semibold text-clay-500 hover:text-clay-600 cursor-pointer">
                Contact support
              </button>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
