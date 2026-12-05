import { Heart } from 'lucide-react';
import { ProductCard } from '../../components/ProductCard';
import { Button, Empty } from '../../components/ui';
import { useStore } from '../../lib/store';

export default function Wishlist() {
  const { wishlist, products } = useStore();
  const list = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-5 lg:px-8 py-8 lg:py-11">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-clay-500">Saved for later</p>
      <h1 className="mt-1.5 font-display text-[30px] lg:text-[36px] font-600 tracking-tight text-ink-900">Wishlist</h1>
      <p className="mt-2 text-[14px] text-mud-500">
        {list.length} {list.length === 1 ? 'craft' : 'crafts'} saved. Wishlisted items notify you when the
        artisan restocks or drops the bulk price.
      </p>

      <div className="mt-8">
        {list.length === 0 ? (
          <Empty
            icon={<Heart className="size-6" />}
            title="Nothing saved yet"
            sub="Tap the heart on any product to keep it here while you decide."
            action={<Button to="/marketplace" variant="accent" size="sm">Browse marketplace</Button>}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((p, i) => <ProductCard key={p.id} p={p} seed={i} />)}
          </div>
        )}
      </div>
    </div>
  );
}
