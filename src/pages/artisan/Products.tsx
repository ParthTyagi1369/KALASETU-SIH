import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mic, Eye, Heart, MessageSquare, Package, Search, ArrowUpRight } from 'lucide-react';
import { PageHead, PageBody } from '../../components/PageHead';
import { Card, Badge, Button, Chip, Stars, Empty, inr, compact, inputCls } from '../../components/ui';
import { CraftArt } from '../../components/CraftArt';
import { useStore } from '../../lib/store';
import { ME } from '../../lib/registry';

type Filter = 'all' | 'live' | 'low-stock' | 'top';

export default function Products() {
  const { products } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');

  const mine = products.filter((p) => p.artisanId === ME.id);
  const list = mine
    .filter((p) => (q ? p.title.toLowerCase().includes(q.toLowerCase()) : true))
    .filter((p) =>
      filter === 'low-stock' ? p.stock < 45
      : filter === 'top' ? p.views > 1500
      : true);

  const totalViews = mine.reduce((s, p) => s + p.views, 0);
  const totalEnq = mine.reduce((s, p) => s + p.enquiries, 0);

  return (
    <>
      <PageHead
        eyebrow="Catalogue"
        title="My Products"
        sub={`${mine.length} live listings · ${compact(totalViews)} total views · ${totalEnq} enquiries received`}
        actions={<Button to="/artisan/voice" variant="accent"><Mic className="size-4" /> Add with voice</Button>}
      />

      <PageBody className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-56">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mud-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your listings…"
                   className={`${inputCls} !py-2.5 pl-10`} />
          </div>
          <div className="flex gap-2">
            {([['all', 'All'], ['low-stock', 'Low stock'], ['top', 'Top performing']] as [Filter, string][]).map(([id, l]) => (
              <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>{l}</Chip>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <Empty
            icon={<Package className="size-6" />}
            title="No listings match"
            sub="Try a different filter, or add a new product by speaking about it for thirty seconds."
            action={<Button to="/artisan/voice" variant="accent" size="sm"><Mic className="size-3.5" /> Add with voice</Button>}
          />
        ) : (
          <div className="space-y-3.5">
            {list.map((p, i) => (
              <Card key={p.id} className="p-4 hover:shadow-lift transition-shadow animate-rise"
                    style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="size-24 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
                    <CraftArt motif={p.motif} seed={i} className="size-full" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="leaf"><span className="size-1.5 rounded-full bg-leaf-500" /> Live</Badge>
                      {p.trending && <Badge tone="clay">Trending</Badge>}
                      {p.stock < 45 && <Badge tone="gold">Low stock · {p.stock}</Badge>}
                    </div>
                    <h3 className="mt-2 text-[15px] font-semibold leading-snug text-ink-900">{p.title}</h3>
                    <p className="mt-1 line-clamp-1 text-[12.5px] text-mud-400">{p.material}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <Stars value={p.rating} size={12} />
                      <span className="text-[11.5px] text-mud-400 tabular-nums">
                        {p.rating || '—'} {p.reviews > 0 && `(${p.reviews})`}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-5 sm:gap-7">
                    {[
                      [Eye, compact(p.views), 'views'],
                      [Heart, String(p.likes), 'likes'],
                      [MessageSquare, String(p.enquiries), 'enquiries'],
                    ].map(([Icon, v, l]) => {
                      const I = Icon as typeof Eye;
                      return (
                        <div key={l as string} className="text-center">
                          <I className="mx-auto size-3.5 text-mud-400" />
                          <p className="mt-1.5 text-[15px] font-bold text-ink-900 tabular-nums">{v as string}</p>
                          <p className="text-[10.5px] text-mud-400">{l as string}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="shrink-0 sm:text-right">
                    <p className="font-display text-[20px] font-600 text-ink-900">{inr(p.price)}</p>
                    <p className="text-[11.5px] text-mud-400">bulk {inr(p.bulkPrice)} @ {p.bulkMinQty}+</p>
                    <Link to={`/product/${p.id}`}
                          className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-clay-500 hover:text-clay-600">
                      View listing <ArrowUpRight className="size-3" />
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </PageBody>
    </>
  );
}
