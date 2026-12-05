import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles, Camera, Check, RefreshCw, Copy, Aperture, Users, MessageCircle,
  ArrowRight, Wand2, TrendingUp, Plus, X, Upload, Mic, Loader2,
} from 'lucide-react';
import { PageHead, PageBody } from '../../components/PageHead';
import { Card, Badge, Button, Field, inputCls, Tabs, useToast, inr, Bar } from '../../components/ui';
import { CraftArt } from '../../components/CraftArt';
import { ME } from '../../lib/registry';
import { useStore } from '../../lib/store';
import { api, type PriceInsight } from '../../lib/api';
import { clearDraft, loadDraft, patchDraft, setPublishedId } from '../../lib/draft';
import type { CraftMotif } from '../../data/types';

const SOCIAL_ICON: Record<string, typeof Aperture> = {
  Instagram: Aperture, Facebook: Users, 'WhatsApp Business': MessageCircle,
};

export default function Catalogue() {
  const nav = useNavigate();
  const toast = useToast();
  const { publishProduct, priceInsight: storeInsight } = useStore();

  /**
   * The draft the Voice Studio just produced. When someone lands here directly
   * the fields stay empty and are simply typed in — the editor works either way.
   */
  const voiced = useMemo(() => loadDraft(), []);
  const d = voiced?.draft;

  const [title, setTitle] = useState(d?.title ?? '');
  const [titleLocal, setTitleLocal] = useState(d?.titleLocal ?? '');
  const [desc, setDesc] = useState(d?.description ?? '');
  const [story, setStory] = useState(d?.craftStory ?? '');
  const [price, setPrice] = useState(d?.price ?? 0);
  const [stock, setStock] = useState(30);
  const [tags, setTags] = useState<string[]>(d?.tags ?? []);
  const [newTag, setNewTag] = useState('');

  const [photoUrl, setPhotoUrl] = useState<string | null>(voiced?.photoUrl ?? null);
  const [enhancements, setEnhancements] = useState<{ title: string; detail: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const [regen, setRegen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [tab, setTab] = useState<'listing' | 'social'>('listing');
  const [insight, setInsight] = useState<PriceInsight>(storeInsight);

  const social = d?.social ?? [];
  const motif = (d?.motif ?? ME.motif) as CraftMotif;
  const category = d?.category ?? ME.motif;

  /*
   * Price guidance for this category, with reasoning written by the model. When
   * the voice draft carried no price, the suggestion becomes the starting value —
   * set here, at the point the number arrives, rather than in a second effect.
   */
  useEffect(() => {
    let live = true;
    api.markets.priceInsight()
      .then((next) => {
        if (!live) return;
        setInsight(next);
        setPrice((current) => (current > 0 ? current : next.suggested));
      })
      .catch(() => undefined);   // the bootstrap figure is already on screen
    return () => { live = false; };
  }, []);

  const rewrite = async () => {
    if (!desc.trim()) return;
    setRegen(true);
    try {
      const { text } = await api.voice.rewrite({
        text: desc,
        title,
        material: d?.material ?? '',
        technique: d?.technique ?? '',
      });
      setDesc(text);
      toast('Description rewritten');
    } catch (err) {
      toast(`Could not rewrite: ${(err as Error).message}`);
    } finally {
      setRegen(false);
    }
  };

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const result = await api.products.uploadPhoto(file);
      setPhotoUrl(result.url);
      setEnhancements(result.enhancements);
      patchDraft({ photoUrl: result.url });
      toast('Photo uploaded and enhanced');
    } catch (err) {
      toast(`Upload failed: ${(err as Error).message}`);
    } finally {
      setUploading(false);
    }
  };

  const publish = async () => {
    if (!title.trim()) { toast('Give the listing a title first'); return; }
    if (price <= 0) { toast('Set a price before publishing'); return; }

    setPublishing(true);
    try {
      const product = await publishProduct({
        title,
        titleLocal,
        category,
        motif,
        price,
        bulkPrice: Math.round(price * 0.74),
        bulkMinQty: 50,
        moq: 25,
        material: d?.material ?? '',
        technique: d?.technique ?? '',
        dimensions: d?.dimensions ?? '',
        weight: d?.weight ?? '',
        leadTimeDays: d?.leadTimeDays ?? 12,
        stock,
        tags,
        badges: ['Handmade', 'Eco-friendly', 'Fair Trade', 'Authentic'],
        description: desc,
        craftStory: story,
        imageUrl: photoUrl,
      });
      setPublishedId(product.id);
      clearDraft();
      nav('/artisan/published');
    } catch (err) {
      toast(`Could not publish: ${(err as Error).message}`);
      setPublishing(false);
    }
  };

  const costBase = insight.materialCost + insight.labourCost + insight.logisticsCost;
  const margin = price > 0 ? Math.round(((price - costBase) / price) * 100) : 0;
  const range = Math.max(1, insight.marketHigh - insight.marketLow);
  const markerPct = Math.min(97, Math.max(3, ((price - insight.marketLow) / range) * 100));

  return (
    <>
      <PageHead
        eyebrow="Step 2 of 3 · Catalogue"
        title="Review your listing"
        sub={voiced
          ? 'This listing was drafted from the seconds you spoke. Change anything that does not sound like you — nothing goes live until you publish.'
          : 'Fill the listing in here, or record your voice first and have it drafted for you.'}
        actions={
          <>
            <Button to="/artisan/voice" variant="outline"><Mic className="size-4" /> Re-record</Button>
            <Button onClick={publish} variant="accent" disabled={publishing}>
              {publishing ? <><Loader2 className="size-4 animate-spin" /> Publishing…</>
                : <>Publish listing <ArrowRight className="size-4" /></>}
            </Button>
          </>
        }
      />

      <PageBody className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          {/* ── Editor ── */}
          <div className="space-y-6">
            <Tabs
              tabs={[
                { id: 'listing', label: 'Product listing' },
                { id: 'social', label: 'Marketing content', count: social.length },
              ]}
              value={tab} onChange={setTab}
            />

            {tab === 'listing' ? (
              <>
                {/* Photo */}
                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13px] font-bold uppercase tracking-[0.1em] text-ink-900">Product photo</h2>
                    <Badge tone="gold"><Sparkles className="size-3" /> AI enhanced</Badge>
                  </div>

                  <input
                    ref={fileInput} type="file" accept="image/*" className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void upload(file);
                      e.target.value = '';
                    }}
                  />

                  {photoUrl ? (
                    <div className="mt-4 flex gap-4">
                      <div className="relative size-40 shrink-0 overflow-hidden rounded-xl ring-1 ring-cream-300">
                        <img src={photoUrl} alt={title || 'Product photo'}
                             className="size-full object-cover" />
                        <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-leaf-500">
                          <Check className="size-3.5 text-white" strokeWidth={3} />
                        </span>
                      </div>
                      <div className="flex-1 space-y-2.5">
                        {enhancements.map((e) => (
                          <div key={e.title} className="flex items-start gap-2.5 rounded-lg bg-cream-100 px-3 py-2.5 ring-1 ring-cream-200">
                            <Check className="mt-0.5 size-3.5 shrink-0 text-leaf-500" strokeWidth={3} />
                            <div>
                              <p className="text-[12.5px] font-semibold text-ink-900">{e.title}</p>
                              <p className="text-[11.5px] text-mud-400">{e.detail}</p>
                            </div>
                          </div>
                        ))}
                        <button onClick={() => fileInput.current?.click()}
                                className="text-[12px] font-semibold text-mud-400 hover:text-clay-500 cursor-pointer">
                          Replace photo
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => fileInput.current?.click()} disabled={uploading}
                            className="mt-4 grid w-full place-items-center gap-3 rounded-xl border-2 border-dashed border-cream-400 bg-cream-50 py-12 transition hover:border-clay-300 hover:bg-clay-50/40 cursor-pointer disabled:opacity-60">
                      <span className="grid size-12 place-items-center rounded-2xl bg-ink-800 text-cream-50">
                        {uploading ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />}
                      </span>
                      <span className="text-[14px] font-semibold text-ink-900">
                        {uploading ? 'Uploading…' : 'Take or upload a photo'}
                      </span>
                      <span className="flex items-center gap-1.5 text-[12px] text-mud-400">
                        <Upload className="size-3" /> AI will clean the background and lighting for you
                      </span>
                    </button>
                  )}
                </Card>

                {/* Fields */}
                <Card className="space-y-5 p-6">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-clay-500" />
                    <h2 className="text-[13px] font-bold uppercase tracking-[0.1em] text-ink-900">
                      Listing content
                    </h2>
                    {voiced && (
                      <Badge tone="neutral" className="ml-auto">From your voice note</Badge>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Product title">
                      <input value={title} onChange={(e) => setTitle(e.target.value)}
                             placeholder="Handwoven Bamboo Fruit Basket" className={inputCls} />
                    </Field>
                    <Field label="Title in your language">
                      <input value={titleLocal} onChange={(e) => setTitleLocal(e.target.value)}
                             placeholder="बांस की टोकरी" className={inputCls} />
                    </Field>
                  </div>

                  <Field label="Description" hint={`${desc.length} characters · marketplace listings convert best between 200 and 500`}>
                    <div className="relative">
                      <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={5}
                                placeholder="Describe the product — material, technique, what makes it yours."
                                className={`${inputCls} resize-none leading-relaxed`} />
                      <button onClick={rewrite} disabled={regen || !desc.trim()}
                              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-ink-800 px-3 py-1.5 text-[11.5px] font-semibold text-cream-50 hover:bg-ink-900 disabled:opacity-50 cursor-pointer">
                        {regen ? <RefreshCw className="size-3 animate-spin" /> : <Wand2 className="size-3" />}
                        {regen ? 'Rewriting…' : 'Rewrite'}
                      </button>
                    </div>
                  </Field>

                  <Field label="Craft story" hint="Shown to buyers on a dedicated tab — listings with a story get 2.4× more enquiries">
                    <textarea value={story} onChange={(e) => setStory(e.target.value)} rows={4}
                              placeholder="How you learned the craft, and where the material comes from."
                              className={`${inputCls} resize-none leading-relaxed`} />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Price (₹)">
                      <input type="number" value={price} onChange={(e) => setPrice(+e.target.value || 0)} className={inputCls} />
                    </Field>
                    <Field label="Units available">
                      <input type="number" value={stock} onChange={(e) => setStock(+e.target.value || 0)} className={inputCls} />
                    </Field>
                  </div>

                  <Field label="Tags" hint="Drafted from your speech and common marketplace search queries">
                    <div className="flex flex-wrap gap-2 rounded-xl bg-cream-50 p-3 ring-1 ring-cream-300">
                      {tags.map((t) => (
                        <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-ink-800 ring-1 ring-cream-300">
                          {t}
                          <button onClick={() => setTags(tags.filter((x) => x !== t))}
                                  className="text-mud-400 hover:text-clay-500 cursor-pointer"><X className="size-3" /></button>
                        </span>
                      ))}
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        const value = newTag.trim();
                        if (value && !tags.includes(value)) setTags([...tags, value]);
                        setNewTag('');
                      }}>
                        <span className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-2.5 py-1.5">
                          <Plus className="size-3 text-mud-400" />
                          <input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder="Add tag"
                                 className="w-20 bg-transparent text-[12px] outline-none placeholder:text-mud-400" />
                        </span>
                      </form>
                    </div>
                  </Field>
                </Card>
              </>
            ) : (
              <div className="space-y-4">
                <Card className="flex items-start gap-3 p-5">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-clay-500" />
                  <p className="text-[13px] leading-relaxed text-mud-500">
                    Ready-to-post pieces drafted from your voice note — one for reach, one for
                    your existing WhatsApp customers, one for long-form. Copy and paste, or let KALASETU
                    post them to your linked accounts.
                  </p>
                </Card>

                {social.length === 0 ? (
                  <Card className="p-8 text-center">
                    <p className="text-[13.5px] text-mud-500">
                      Record your voice in the studio and three posts are drafted here.
                    </p>
                    <Button to="/artisan/voice" variant="outline" size="sm" className="mt-4">
                      <Mic className="size-3.5" /> Open Voice Studio
                    </Button>
                  </Card>
                ) : social.map((s) => {
                  const Icon = SOCIAL_ICON[s.platform] ?? Aperture;
                  return (
                    <Card key={s.platform} className="p-5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-ink-900">
                          <span className="grid size-8 place-items-center rounded-lg bg-cream-200 text-ink-700"><Icon className="size-4" /></span>
                          {s.platform}
                        </span>
                        <button onClick={() => { navigator.clipboard?.writeText(s.text); toast(`${s.platform} caption copied`); }}
                                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-mud-500 hover:bg-cream-200 hover:text-ink-800 cursor-pointer">
                          <Copy className="size-3.5" /> Copy
                        </button>
                      </div>
                      <p className="mt-3.5 whitespace-pre-line rounded-xl bg-cream-100 p-4 text-[13px] leading-relaxed text-ink-800 ring-1 ring-cream-200">
                        {s.text}
                      </p>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Sidebar: preview + pricing ── */}
          <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <Card className="overflow-hidden">
              <div className="border-b border-cream-200 px-5 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-mud-400">Buyer preview</p>
              </div>
              {photoUrl
                ? <img src={photoUrl} alt={title || 'Product'} className="aspect-[4/3] w-full object-cover" />
                : <CraftArt motif={motif} seed={1} className="aspect-[4/3] w-full" />}
              <div className="p-5">
                <div className="flex flex-wrap gap-1.5">
                  {['Handmade', 'Eco-friendly', 'Fair Trade'].map((b) => (
                    <Badge key={b} tone="leaf">{b}</Badge>
                  ))}
                </div>
                <h3 className="mt-3 text-[15px] font-semibold leading-snug text-ink-900">
                  {title || 'Your product title'}
                </h3>
                <p className="mt-2 line-clamp-3 text-[12.5px] leading-relaxed text-mud-500">
                  {desc || 'Your description will appear here.'}
                </p>
                <div className="mt-4 flex items-end justify-between">
                  <span className="font-display text-[24px] font-600 text-ink-900">{inr(price)}</span>
                  <span className="text-[11.5px] text-mud-400">{stock} in stock</span>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-4 text-leaf-500" />
                <h2 className="text-[13px] font-bold uppercase tracking-[0.1em] text-ink-900">Price guidance</h2>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex justify-between text-[11.5px] font-semibold">
                  <span className="text-mud-400 tabular-nums">{inr(insight.marketLow)}</span>
                  <span className="text-mud-400">Market range</span>
                  <span className="text-mud-400 tabular-nums">{inr(insight.marketHigh)}</span>
                </div>
                <div className="relative h-2.5 rounded-full bg-cream-200">
                  <div className="absolute inset-y-0 rounded-full bg-leaf-100"
                       style={{ left: '18%', right: '22%' }} />
                  <div className="absolute -top-1 size-4.5 -translate-x-1/2 rounded-full border-[3px] border-white bg-clay-500 shadow-soft transition-all"
                       style={{ left: `${markerPct}%` }} />
                </div>
                <div className="mt-3 flex justify-between text-[12px]">
                  <span className="text-mud-500">Cluster average <b className="text-ink-800 tabular-nums">{inr(insight.marketAvg)}</b></span>
                  <span className="font-semibold text-clay-500">Your price {inr(price)}</span>
                </div>
              </div>

              <dl className="mt-5 space-y-2 border-t border-cream-200 pt-4 text-[12.5px]">
                {[
                  ['Material cost', insight.materialCost],
                  ['Labour', insight.labourCost],
                  ['Logistics', insight.logisticsCost],
                ].map(([l, v]) => (
                  <div key={l as string} className="flex justify-between">
                    <dt className="text-mud-400">{l}</dt>
                    <dd className="font-medium text-ink-800 tabular-nums">{inr(v as number)}</dd>
                  </div>
                ))}
                <div className="flex justify-between border-t border-cream-200 pt-2">
                  <dt className="font-semibold text-ink-900">Your margin</dt>
                  <dd className={`font-bold tabular-nums ${margin >= 35 ? 'text-leaf-500' : 'text-clay-500'}`}>{margin}%</dd>
                </div>
              </dl>
              <div className="mt-2"><Bar value={Math.max(0, margin)} tone={margin >= 35 ? '#1E8A6E' : '#C85C36'} /></div>

              <p className="mt-4 rounded-xl bg-cream-100 p-3.5 text-[12px] leading-relaxed text-mud-500 ring-1 ring-cream-200">
                {insight.reason}
              </p>

              {price !== insight.suggested && insight.suggested > 0 && (
                <Button onClick={() => setPrice(insight.suggested)} variant="outline" size="sm" full className="mt-3">
                  Use AI suggestion {inr(insight.suggested)}
                </Button>
              )}
            </Card>

            <Button onClick={publish} variant="accent" size="lg" full disabled={publishing}>
              {publishing ? <><Loader2 className="size-4 animate-spin" /> Publishing…</>
                : <><Check className="size-4" /> Publish to marketplace</>}
            </Button>
          </div>
        </div>
      </PageBody>
    </>
  );
}
