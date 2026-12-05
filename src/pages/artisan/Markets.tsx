import { useEffect, useState } from 'react';
import {
  TrendingUp, Store, Globe2, Building2, CalendarDays, Sparkles, ArrowRight, IndianRupee,
} from 'lucide-react';
import { PageHead, PageBody } from '../../components/PageHead';
import { Card, Badge, Button, Chip, MatchRing, Bar, useToast, inr } from '../../components/ui';
import { ME } from '../../lib/registry';
import { useStore } from '../../lib/store';
import { api } from '../../lib/api';
import type { PriceInsight } from '../../lib/api';
import type { MarketSignal } from '../../data/types';

const KIND: Record<MarketSignal['kind'], { label: string; icon: typeof Store }> = {
  marketplace:   { label: 'Marketplace',   icon: Store },
  exhibition:    { label: 'Exhibition',    icon: CalendarDays },
  export:        { label: 'Export',        icon: Globe2 },
  institutional: { label: 'Institutional', icon: Building2 },
};

const DEMAND_TONE: Record<MarketSignal['demand'], 'leaf' | 'gold' | 'clay' | 'neutral'> = {
  Peak: 'clay', Rising: 'leaf', Steady: 'neutral', Seasonal: 'gold',
};

export default function Markets() {
  const toast = useToast();
  const { priceInsight } = useStore();
  const [kind, setKind] = useState<'all' | MarketSignal['kind']>('all');
  const [signals, setSignals] = useState<MarketSignal[]>([]);
  const [insight, setInsight] = useState<PriceInsight>(priceInsight);

  /**
   * Channel fit and pricing are both scored server-side against this artisan's
   * flagship product, so the ranking reflects their actual catalogue.
   */
  useEffect(() => {
    let live = true;
    void api.markets.signals()
      .then((r) => { if (live) setSignals(r.signals); })
      .catch(() => undefined);
    void api.markets.priceInsight()
      .then((r) => { if (live) setInsight(r); })
      .catch(() => undefined);
    return () => { live = false; };
  }, []);

  const list = signals.filter((m) => (kind === 'all' ? true : m.kind === kind));

  const H = insight.history;
  const max = Math.max(...H, 1);
  const min = Math.min(...H, 0);
  const costBase = insight.materialCost + insight.labourCost + insight.logisticsCost;
  const suggestedMargin = insight.suggested > 0
    ? Math.round(((insight.suggested - costBase) / insight.suggested) * 100)
    : 0;

  return (
    <>
      <PageHead
        eyebrow="ML recommendation engine"
        title="Markets & Pricing"
        sub={`Six selling channels ranked for ${ME.craft.toLowerCase()} out of ${ME.state}, using demand signals, realised prices and your cluster's fulfilment capacity.`}
        actions={<Button variant="accent" onClick={() => toast('Weekly market digest enabled')}><Sparkles className="size-4" /> Get weekly digest</Button>}
      />

      <PageBody className="space-y-8">
        {/* Pricing intelligence */}
        <section>
          <h2 className="mb-4 font-display text-[20px] font-600 text-ink-900">Pricing intelligence</h2>
          <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <Card className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-mud-400">
                    Handwoven Bamboo Fruit Basket
                  </p>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="font-display text-[32px] font-600 text-ink-900">{inr(insight.yourPrice)}</span>
                    <span className="text-[13px] text-mud-400">your price</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-leaf-500">AI suggested</p>
                  <p className="mt-2 font-display text-[32px] font-600 text-leaf-500">{inr(insight.suggested)}</p>
                </div>
              </div>

              {/* 12-month realised price chart */}
              <div className="mt-7">
                <div className="flex h-32 items-end gap-1.5">
                  {H.map((v, i) => {
                    const pct = ((v - min) / (max - min)) * 100;
                    const isNow = i === 6;
                    return (
                      <div key={i} className="group relative flex h-full flex-1 flex-col justify-end">
                        <div
                          className={`w-full rounded-t-md transition-all ${isNow ? 'bg-clay-500' : 'bg-ink-800/15 group-hover:bg-ink-800/30'}`}
                          style={{ height: `${Math.max(12, pct)}%`, minHeight: 10 }}
                        />
                        <span className="pointer-events-none absolute -top-1 left-1/2 -translate-y-full -translate-x-1/2 rounded-md bg-ink-900 px-1.5 py-0.5 text-[10px] font-semibold text-cream-50 opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                          ₹{v}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex justify-between text-[10.5px] text-mud-400">
                  <span>Sep 2025</span><span className="font-semibold text-clay-500">You are here</span><span>Aug 2026</span>
                </div>
                <p className="mt-1 text-[11.5px] text-mud-400">
                  Median realised price for comparable bamboo baskets in eastern India
                </p>
              </div>

              <p className="mt-5 rounded-xl bg-cream-100 p-4 text-[12.5px] leading-relaxed text-mud-600 ring-1 ring-cream-200">
                {insight.reason}
              </p>
            </Card>

            <div className="space-y-5">
              <Card className="p-6">
                <h3 className="text-[13px] font-bold uppercase tracking-[0.1em] text-ink-900">Cost breakdown</h3>
                <div className="mt-5 space-y-4">
                  {[
                    ['Material', insight.materialCost, '#8F6B33'],
                    ['Labour', insight.labourCost, '#C85C36'],
                    ['Logistics', insight.logisticsCost, '#33406F'],
                    [`Margin at ${inr(insight.suggested)}`, insight.suggested - costBase, '#1E8A6E'],
                  ].map(([l, v, c]) => (
                    <div key={l as string}>
                      <div className="mb-1.5 flex justify-between text-[12.5px]">
                        <span className="text-mud-500">{l as string}</span>
                        <span className="font-semibold text-ink-900 tabular-nums">{inr(v as number)}</span>
                      </div>
                      <Bar value={((v as number) / insight.suggested) * 100} tone={c as string} />
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between rounded-xl bg-leaf-100 px-4 py-3">
                  <span className="text-[12.5px] font-semibold text-leaf-600">Margin at suggested price</span>
                  <span className="font-display text-[18px] font-600 text-leaf-600">{suggestedMargin}%</span>
                </div>
              </Card>

              <Card className="flex items-center gap-4 p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-marigold-100 text-marigold-600">
                  <IndianRupee className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink-900">₹1,134 extra per 9 orders</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-mud-500">
                    What raising to ₹925 would have added to last month's sales.
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Channels */}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-[20px] font-600 text-ink-900">Where to sell next</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={kind === 'all'} onClick={() => setKind('all')}>All channels</Chip>
              {(Object.keys(KIND) as MarketSignal['kind'][]).map((k) => (
                <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{KIND[k].label}</Chip>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {list.map((m, i) => {
              const K = KIND[m.kind];
              return (
                <Card key={m.id} className="p-5 hover:shadow-lift transition-shadow animate-rise"
                      style={{ animationDelay: `${i * 50}ms` }}>
                  <div className="flex items-start gap-4">
                    <MatchRing value={m.fitScore} size={54} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="sky"><K.icon className="size-3" /> {K.label}</Badge>
                        <Badge tone={DEMAND_TONE[m.demand]}><TrendingUp className="size-3" /> {m.demand}</Badge>
                      </div>
                      <h3 className="mt-2.5 text-[16px] font-semibold leading-snug text-ink-900">{m.channel}</h3>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-mud-500">{m.note}</p>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-cream-200 pt-4">
                    {[
                      ['Avg. realised', inr(m.avgPrice)],
                      ['Commission', m.commission],
                      ['Window', m.window],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-mud-400">{k}</dt>
                        <dd className="mt-1 text-[13px] font-semibold text-ink-900">{v}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-cream-100 px-4 py-3 ring-1 ring-cream-200">
                    <Sparkles className="size-3.5 shrink-0 text-clay-500" />
                    <span className="flex-1 text-[12px] font-semibold text-ink-800">{m.action}</span>
                    <button onClick={() => toast(`Started: ${m.action}`)}
                            className="shrink-0 text-clay-500 hover:text-clay-600 cursor-pointer">
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      </PageBody>
    </>
  );
}
