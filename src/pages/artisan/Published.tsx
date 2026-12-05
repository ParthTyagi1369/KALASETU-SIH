import { Link } from 'react-router-dom';
import {
  Check, Share2, Eye, Truck, MapPin, ArrowRight, Store, Sparkles, Package,
} from 'lucide-react';
import { PageBody } from '../../components/PageHead';
import { Card, Badge, Button, inr } from '../../components/ui';
import { CraftArt } from '../../components/CraftArt';
import { useStore } from '../../lib/store';
import { COLLECTION_POINTS, ME } from '../../lib/registry';
import { getPublishedId } from '../../lib/draft';

export default function Published() {
  const { products } = useStore();
  const publishedId = getPublishedId();
  const p = products.find((x) => x.id === publishedId) ?? products[0];

  if (!p) return null;

  return (
    <PageBody className="max-w-3xl">
      <div className="text-center animate-rise">
        <span className="mx-auto grid size-20 place-items-center rounded-3xl bg-leaf-500 shadow-lift">
          <Check className="size-10 text-white" strokeWidth={2.5} />
        </span>
        <h1 className="mt-7 font-display text-[30px] sm:text-[36px] font-600 leading-tight tracking-tight text-ink-900">
          आपका प्रोडक्ट बाज़ार में आ गया है!
        </h1>
        <p className="mt-2 text-[15px] text-mud-500">Your product is live on the marketplace · धन्यवाद 🙏</p>
      </div>

      {/* Live card */}
      <Card className="mt-9 overflow-hidden animate-rise" style={{ animationDelay: '100ms' }}>
        <div className="flex flex-col sm:flex-row">
          <div className="sm:w-52 shrink-0">
            <CraftArt motif={p.motif} seed={1} className="h-full min-h-44 w-full" />
          </div>
          <div className="flex-1 p-6">
            <div className="flex items-center gap-2">
              <Badge tone="leaf"><span className="size-1.5 rounded-full bg-leaf-500" /> Live</Badge>
              <Badge tone="neutral">Verified artisan</Badge>
            </div>
            <h2 className="mt-3 font-display text-[20px] font-600 leading-snug text-ink-900">{p.title}</h2>
            <p className="mt-1.5 text-[12.5px] text-mud-400">
              {ME.name} · {ME.village}, {ME.state}
            </p>
            <div className="mt-4 flex items-end justify-between">
              <span className="font-display text-[26px] font-600 text-ink-900">{inr(p.price)}</span>
              <span className="text-[12px] text-mud-400">{p.stock} units in stock</span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Button to={`/product/${p.id}`} size="sm" variant="primary">
                <Eye className="size-3.5" /> View as buyer
              </Button>
              <Button size="sm" variant="outline"><Share2 className="size-3.5" /> Share link</Button>
            </div>
          </div>
        </div>
      </Card>

      {/* What happens next */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3 animate-rise" style={{ animationDelay: '180ms' }}>
        {[
          { i: Store, t: 'Listed everywhere', d: 'Visible on KALASETU, seeded to eSARAS and ONDC catalogues.' },
          { i: Sparkles, t: 'Buyers matched', d: 'Your listing is pushed to B2B buyers searching your category.' },
          { i: Truck, t: 'Logistics ready', d: 'Orders route through your nearest government collection point.' },
        ].map((s) => (
          <Card key={s.t} className="p-5">
            <span className="grid size-9 place-items-center rounded-xl bg-cream-200 text-ink-700"><s.i className="size-4" /></span>
            <p className="mt-3.5 text-[13.5px] font-semibold text-ink-900">{s.t}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-mud-500">{s.d}</p>
          </Card>
        ))}
      </div>

      {/* Drop-off */}
      <Card className="mt-8 p-6 animate-rise" style={{ animationDelay: '240ms' }}>
        <div className="flex items-center gap-2.5">
          <Package className="size-4 text-clay-500" />
          <h3 className="text-[13px] font-bold uppercase tracking-[0.1em] text-ink-900">
            जब ऑर्डर आए · When an order arrives
          </h3>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-mud-500">
          Pack the product and take it to any of these collection points. It is verified for authenticity
          at the hub, sealed with a craft tag, and delivered nationally through government logistics.
          You never arrange a courier.
        </p>
        <div className="mt-5 space-y-2.5">
          {COLLECTION_POINTS.map((c) => (
            <div key={c.name} className="flex items-center gap-3.5 rounded-xl bg-cream-100 px-4 py-3 ring-1 ring-cream-200">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-ink-700 ring-1 ring-cream-300">
                <MapPin className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink-900">{c.name}</p>
                <p className="text-[11.5px] text-mud-400">{c.type} · {c.slot}</p>
              </div>
              <span className="shrink-0 text-[12px] font-bold text-clay-500 tabular-nums">{c.distance}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Button to="/artisan" size="lg" variant="primary">होम पर जाएं · Go to dashboard</Button>
        <Button to="/artisan/voice" size="lg" variant="outline">Add another product <ArrowRight className="size-4" /></Button>
      </div>

      <p className="mt-6 text-center text-[12.5px] text-mud-400">
        Want more buyers? <Link to="/artisan/markets" className="font-semibold text-clay-500 hover:text-clay-600">See which channels fit this product →</Link>
      </p>
    </PageBody>
  );
}
