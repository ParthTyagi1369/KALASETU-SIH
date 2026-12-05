import { useState } from 'react';
import {
  Landmark, Sparkles, Check, Clock, FileText, ExternalLink, ChevronDown,
  Search, ShieldCheck, AlertCircle, Volume2,
} from 'lucide-react';
import { PageHead, PageBody } from '../../components/PageHead';
import { Card, Badge, Button, Chip, MatchRing, useToast, inputCls, Empty } from '../../components/ui';
import { ME } from '../../lib/registry';
import { useStore } from '../../lib/store';
import type { Scheme } from '../../data/types';

type Filter = 'all' | 'eligible' | 'applied' | 'action-needed';

const STATUS: Record<Scheme['status'], { label: string; tone: 'leaf' | 'gold' | 'clay'; icon: typeof Check }> = {
  'eligible':      { label: 'Eligible',      tone: 'leaf', icon: ShieldCheck },
  'applied':       { label: 'Applied',       tone: 'gold', icon: Clock },
  'action-needed': { label: 'Action needed', tone: 'clay', icon: AlertCircle },
};

export default function Schemes() {
  const toast = useToast();
  const { schemes: SCHEMES, applyToScheme } = useStore();
  const [applying, setApplying] = useState<string | null>(null);

  const apply = async (id: string, name: string) => {
    setApplying(id);
    try {
      await applyToScheme(id);
      toast(`Application started for ${name}`);
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setApplying(null);
    }
  };

  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>('s1');

  const list = SCHEMES
    .filter((s) => (filter === 'all' ? true : s.status === filter))
    .filter((s) => (q ? (s.name + s.summary + s.tags.join()).toLowerCase().includes(q.toLowerCase()) : true));

  const counts = {
    all: SCHEMES.length,
    eligible: SCHEMES.filter((s) => s.status === 'eligible').length,
    applied: SCHEMES.filter((s) => s.status === 'applied').length,
    'action-needed': SCHEMES.filter((s) => s.status === 'action-needed').length,
  };

  return (
    <>
      <PageHead
        eyebrow="Agentic RAG · scheme discovery"
        title="Government schemes for you"
        sub="Six schemes matched against your craft, state, cluster and turnover — retrieved from myScheme, PM Vishwakarma and the Handicrafts Commissioner's databases, then ranked by how well they fit your profile."
        actions={
          <Button variant="outline" onClick={() => toast('Reading all matches aloud in हिन्दी')}>
            <Volume2 className="size-4" /> Read aloud
          </Button>
        }
      />

      <PageBody className="space-y-6">
        {/* Profile the RAG matched against */}
        <Card className="relative overflow-hidden !bg-ink-900 !ring-ink-800 p-6">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-ink-700/40 blur-3xl" />
          <div className="relative flex flex-wrap items-center gap-x-8 gap-y-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="size-4 text-marigold-500" />
              <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-marigold-500">Matched against</span>
            </div>
            {[
              ['Craft', ME.craft],
              ['State', ME.state],
              ['Cluster', ME.cluster],
              ['Practice', `${ME.generations} generations`],
              ['Turnover band', 'Below ₹5 lakh'],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-500">{k}</p>
                <p className="mt-0.5 text-[13px] font-semibold text-cream-50">{v}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-56">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mud-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search schemes, benefits, ministries…"
                   className={`${inputCls} !py-2.5 pl-10`} />
          </div>
          <div className="flex flex-wrap gap-2">
            {([['all', 'All'], ['eligible', 'Eligible'], ['action-needed', 'Action needed'], ['applied', 'Applied']] as [Filter, string][]).map(([id, l]) => (
              <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>
                {l} <span className="ml-1 opacity-60 tabular-nums">{counts[id]}</span>
              </Chip>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <Empty icon={<Landmark className="size-6" />} title="No schemes match" sub="Try a different filter or search term." />
        ) : (
          <div className="space-y-3.5">
            {list.map((s, i) => {
              const st = STATUS[s.status];
              const isOpen = open === s.id;
              return (
                <Card key={s.id} className="overflow-hidden animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
                  <button onClick={() => setOpen(isOpen ? null : s.id)}
                          className="flex w-full items-start gap-4 p-5 text-left cursor-pointer hover:bg-cream-50 transition-colors">
                    <MatchRing value={s.match} size={58} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={st.tone}><st.icon className="size-3" /> {st.label}</Badge>
                        {s.tags.map((t) => <Badge key={t} tone="neutral">{t}</Badge>)}
                      </div>
                      <h3 className="mt-2.5 font-display text-[18px] font-600 leading-snug text-ink-900">{s.name}</h3>
                      <p className="mt-0.5 text-[12px] text-mud-400">{s.ministry}</p>
                      <p className="mt-2 text-[13px] font-medium text-ink-700">{s.benefit}</p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-display text-[17px] font-600 text-leaf-500">{s.amount}</p>
                      <p className="mt-1 flex items-center justify-end gap-1 text-[11.5px] text-mud-400">
                        <Clock className="size-3" /> {s.deadline}
                      </p>
                      <ChevronDown className={`ml-auto mt-3 size-4 text-mud-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-cream-200 bg-cream-50 p-5">
                      <p className="max-w-3xl text-[13.5px] leading-relaxed text-mud-600">{s.summary}</p>

                      <div className="mt-5 grid gap-5 sm:grid-cols-2">
                        <div>
                          <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-900">
                            <ShieldCheck className="size-3.5 text-leaf-500" /> Why you qualify
                          </h4>
                          <ul className="mt-3 space-y-2">
                            {s.eligibility.map((e) => (
                              <li key={e} className="flex items-start gap-2.5">
                                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-leaf-500">
                                  <Check className="size-2.5 text-white" strokeWidth={4} />
                                </span>
                                <span className="text-[12.5px] leading-relaxed text-mud-600">{e}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-900">
                            <FileText className="size-3.5 text-clay-500" /> Documents you need
                          </h4>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {s.documents.map((d) => (
                              <span key={d} className="rounded-lg bg-white px-3 py-1.5 text-[12px] font-medium text-ink-800 ring-1 ring-cream-300">
                                {d}
                              </span>
                            ))}
                          </div>
                          <p className="mt-3.5 rounded-xl bg-marigold-100 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-marigold-600">
                            KALASETU already holds your Aadhaar and bank details from onboarding — you
                            will only be asked for what is missing.
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2.5">
                        {s.status === 'applied' ? (
                          <Button variant="outline" size="sm" disabled>Application submitted · under review</Button>
                        ) : (
                          <Button size="sm" variant="accent" disabled={applying === s.id}
                                  onClick={() => void apply(s.id, s.name)}>
                            {applying === s.id ? 'Submitting…' : 'Apply with KALASETU'}
                          </Button>
                        )}
                        <Button size="sm" variant="outline"
                                onClick={() => { if (s.url) window.open(s.url, '_blank', 'noopener'); else toast('No portal link on record'); }}>
                          <ExternalLink className="size-3.5" /> Official portal
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => toast('Explaining this scheme in हिन्दी')}>
                          <Volume2 className="size-3.5" /> Explain in my language
                        </Button>
                      </div>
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
