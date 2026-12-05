import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, Check, ArrowRight, Star, ShoppingBag } from 'lucide-react';
import { Card, Badge, Button, Tabs, Stars, Empty, inr } from '../../components/ui';
import { CraftArt, ArtisanAvatar } from '../../components/CraftArt';
import { artisanById } from '../../lib/registry';
import { useStore } from '../../lib/store';
import type { Order } from '../../data/types';

const TONE: Record<Order['stage'], 'neutral' | 'sky' | 'gold' | 'leaf'> = {
  placed: 'neutral', verified: 'sky', packed: 'sky', transit: 'gold', delivered: 'leaf',
};

export default function MyOrders() {
  const { orders, products } = useStore();
  const [tab, setTab] = useState<'active' | 'delivered'>('active');

  const active = orders.filter((o) => o.stage !== 'delivered');
  const done = orders.filter((o) => o.stage === 'delivered');
  const list = tab === 'active' ? active : done;

  return (
    <div className="mx-auto max-w-5xl px-5 lg:px-8 py-8 lg:py-11">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-clay-500">Your purchases</p>
      <h1 className="mt-1.5 font-display text-[30px] lg:text-[36px] font-600 tracking-tight text-ink-900">My Orders</h1>
      <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-mud-500">
        Track every order from the artisan's workshop to your door, and rate what arrives to lift the
        artisan's trust score.
      </p>

      <div className="mt-7">
        <Tabs
          tabs={[
            { id: 'active', label: 'Active', count: active.length },
            { id: 'delivered', label: 'Delivered', count: done.length },
          ]}
          value={tab} onChange={setTab}
        />
      </div>

      <div className="mt-6 space-y-4">
        {list.length === 0 ? (
          <Empty
            icon={<ShoppingBag className="size-6" />}
            title={tab === 'active' ? 'No active orders' : 'Nothing delivered yet'}
            sub="Browse the marketplace and send an enquiry to a verified artisan."
            action={<Button to="/marketplace" variant="accent" size="sm">Browse marketplace</Button>}
          />
        ) : (
          list.map((o, i) => {
            const p = products.find((x) => x.id === o.productId)!;
            const a = artisanById(p.artisanId);
            const stepsDone = o.timeline.filter((t) => t.done).length;
            return (
              <Card key={o.id} className="p-5 animate-rise transition-shadow hover:shadow-lift"
                    style={{ animationDelay: `${i * 55}ms` }}>
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="size-24 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
                    <CraftArt motif={p.motif} seed={i + 1} className="size-full" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] font-semibold text-mud-500">#{o.id}</span>
                      <Badge tone={TONE[o.stage]}>
                        {o.stage === 'delivered' ? <Check className="size-3" />
                          : o.stage === 'transit' ? <Truck className="size-3" /> : <Package className="size-3" />}
                        {o.timeline.find((t) => t.stage === o.stage)?.label}
                      </Badge>
                      <Badge tone="neutral">{o.channel}</Badge>
                    </div>

                    <Link to={`/product/${p.id}`}
                          className="mt-2 block text-[15px] font-semibold leading-snug text-ink-900 hover:text-clay-600">
                      {p.title}
                    </Link>

                    <div className="mt-2 flex items-center gap-2">
                      <ArtisanAvatar motif={a.motif} name={a.name} className="size-5" />
                      <span className="text-[12px] text-mud-400">{a.name} · {a.state}</span>
                    </div>

                    <div className="mt-3.5 flex items-center gap-2.5">
                      <div className="flex max-w-64 flex-1 gap-1">
                        {o.timeline.map((t, k) => (
                          <span key={k} className={`h-1.5 flex-1 rounded-full ${t.done ? 'bg-leaf-500' : 'bg-cream-300'}`} />
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-mud-400 tabular-nums">{stepsDone}/5</span>
                      <span className="text-[11.5px] text-mud-400">
                        {o.stage === 'delivered' ? `Delivered ${o.timeline[4].at}` : `ETA ${o.eta}`}
                      </span>
                    </div>

                    {o.rated && (
                      <div className="mt-3 flex items-center gap-2">
                        <Stars value={o.rated} size={13} />
                        <span className="text-[11.5px] text-mud-400">You rated this order</span>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col justify-between gap-3 sm:items-end">
                    <div className="sm:text-right">
                      <p className="font-display text-[22px] font-600 text-ink-900">{inr(o.total)}</p>
                      <p className="text-[11.5px] text-mud-400">{o.qty} {o.qty === 1 ? 'unit' : 'units'}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {o.stage === 'delivered' && !o.rated && (
                        <Button to={`/orders/${o.id}/rate`} size="sm" variant="accent">
                          <Star className="size-3.5" /> Rate
                        </Button>
                      )}
                      <Button to={`/orders/${o.id}`} size="sm" variant="outline">
                        Track <ArrowRight className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
