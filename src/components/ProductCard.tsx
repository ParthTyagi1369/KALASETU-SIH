import { Link } from 'react-router-dom';
import { Heart, ShieldCheck, Eye } from 'lucide-react';
import { Card, Badge, Stars, inr } from './ui';
import { CraftArt, ArtisanAvatar } from './CraftArt';
import { artisanById } from '../lib/registry';
import { useStore } from '../lib/store';
import type { Product } from '../data/types';

export function ProductCard({ p, seed = 0 }: { p: Product; seed?: number }) {
  const { wishlist, toggleWish } = useStore();
  const a = artisanById(p.artisanId);
  const wished = wishlist.includes(p.id);
  const off = Math.round((1 - p.bulkPrice / p.price) * 100);

  return (
    <Link to={`/product/${p.id}`} className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden transition-all hover:shadow-lift hover:-translate-y-1">
        <div className="relative aspect-[4/3] overflow-hidden">
          <CraftArt motif={p.motif} seed={seed} className="size-full transition-transform duration-500 group-hover:scale-105" />

          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {p.trending && <Badge tone="ink" className="!bg-ink-900/85 backdrop-blur">Trending</Badge>}
            {p.badges.includes('GI Tagged') && <Badge tone="gold" className="!bg-marigold-100/95 backdrop-blur">GI Tagged</Badge>}
          </div>

          <button
            onClick={(e) => { e.preventDefault(); toggleWish(p.id); }}
            aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/85 backdrop-blur transition hover:bg-white cursor-pointer"
          >
            <Heart className={`size-4 transition ${wished ? 'fill-clay-500 text-clay-500' : 'text-mud-500'}`} />
          </button>

          {p.stock < 15 && (
            <span className="absolute bottom-3 left-3 rounded-full bg-clay-500 px-2.5 py-1 text-[10.5px] font-bold text-white">
              Only {p.stock} left
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-ink-900 transition-colors group-hover:text-clay-600">
            {p.title}
          </h3>

          <div className="mt-2.5 flex items-center gap-2">
            <ArtisanAvatar motif={a.motif} name={a.name} className="size-6" />
            <span className="truncate text-[12px] text-mud-500">{a.name}</span>
            {a.verified && <ShieldCheck className="size-3.5 shrink-0 text-leaf-500" />}
          </div>
          <p className="mt-1 truncate text-[11.5px] text-mud-400">{a.village}, {a.state}</p>

          <div className="mt-auto pt-3.5">
            <div className="flex items-end justify-between">
              <div>
                <span className="font-display text-[19px] font-600 text-ink-900">{inr(p.price)}</span>
                <span className="ml-1.5 text-[11px] text-mud-400">retail</span>
              </div>
              <span className="flex items-center gap-1.5">
                {p.rating > 0 ? (
                  <>
                    <Stars value={p.rating} size={12} />
                    <span className="text-[11px] text-mud-400 tabular-nums">({p.reviews})</span>
                  </>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] text-mud-400"><Eye className="size-3" /> New</span>
                )}
              </span>
            </div>
            <p className="mt-2 rounded-lg bg-cream-100 px-2.5 py-1.5 text-[11px] font-medium text-mud-500 ring-1 ring-cream-200">
              Bulk <b className="text-leaf-600">{inr(p.bulkPrice)}</b> at {p.bulkMinQty}+ · save {off}%
            </p>
          </div>
        </div>
      </Card>
    </Link>
  );
}
