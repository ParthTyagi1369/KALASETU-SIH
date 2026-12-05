import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic, Square, RotateCcw, Sparkles, Check, Languages, ArrowRight, Loader2, Camera, Info,
  AlertTriangle, Cpu,
} from 'lucide-react';
import { PageHead, PageBody } from '../../components/PageHead';
import { Card, Badge, Button, Bar } from '../../components/ui';
import { LANGUAGES, PIPELINE } from '../../lib/registry';
import { useStore } from '../../lib/store';
import { api, ApiError, type ExtractedFields, type VoiceDraft } from '../../lib/api';
import { saveDraft } from '../../lib/draft';

type Phase = 'idle' | 'recording' | 'processing' | 'done' | 'error';

/** Delay between transcript chunks, so the text arrives at a readable pace. */
const CHUNK_MS = 1100;

export default function VoiceStudio() {
  const nav = useNavigate();
  const { lang, status } = useStore();

  const [phase, setPhase] = useState<Phase>('idle');
  const [chunks, setChunks] = useState<string[]>([]);
  const [chunkIdx, setChunkIdx] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [step, setStep] = useState(0);
  const [translation, setTranslation] = useState('');
  const [extracted, setExtracted] = useState<ExtractedFields>({});
  const [draft, setDraft] = useState<VoiceDraft | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const timers = useRef<number[]>([]);
  const sessionId = useRef<string | null>(null);
  /** Set on unmount so a late API response cannot touch a dead component. */
  const cancelled = useRef(false);

  const stages = PIPELINE.stages;
  const langName = LANGUAGES.find((l) => l.code === lang)?.native ?? 'हिन्दी';
  const transcript = chunks.slice(0, chunkIdx).join('');

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  // Reset on mount, not just on unmount: StrictMode mounts, unmounts and
  // remounts in development, and a flag only ever set true would leave every
  // later await bailing out.
  useEffect(() => {
    cancelled.current = false;
    return () => { cancelled.current = true; clearTimers(); };
  }, [clearTimers]);

  /**
   * Stages 2–4. Each request advances the pipeline display as it resolves, so
   * what the artisan watches is the real backend making progress.
   */
  const runPipeline = useCallback(async (id: string) => {
    setPhase('processing');
    setStep(1);

    try {
      const t = await api.voice.translate(id);
      if (cancelled.current) return;
      setTranslation(t.translation);
      setStep(2);

      const e = await api.voice.extract(id);
      if (cancelled.current) return;
      setExtracted(e.extracted);
      setStep(3);

      const g = await api.voice.generate(id);
      if (cancelled.current) return;
      setDraft(g.draft);
      setStep(4);
      setPhase('done');

      saveDraft({
        sessionId: id,
        lang,
        transcript: chunks.join(''),
        translation: t.translation,
        extracted: e.extracted,
        draft: g.draft,
        source: g.source,
      });
    } catch (err) {
      if (cancelled.current) return;
      setFailure(
        err instanceof ApiError && err.status === 0
          ? 'Cannot reach the KALASETU server. Start it with `npm run dev:api`.'
          : (err as Error).message,
      );
      setPhase('error');
    }
  }, [chunks, lang]);

  const finish = useCallback(() => {
    clearTimers();
    setChunkIdx(chunks.length);
    if (sessionId.current) void runPipeline(sessionId.current);
  }, [chunks.length, clearTimers, runPipeline]);

  /** Latest `finish`, so the scheduled auto-stop never calls a stale closure. */
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = useCallback(async () => {
    clearTimers();
    setFailure(null);
    setTranslation('');
    setExtracted({});
    setDraft(null);
    setChunkIdx(0);
    setSeconds(0);
    setStep(0);
    setPhase('recording');

    try {
      const started = await api.voice.start(lang);
      if (cancelled.current) return;
      sessionId.current = started.sessionId;
      setChunks(started.chunks);

      // Reveal the transcript chunk by chunk, then stop on its own.
      started.chunks.forEach((_, i) => {
        timers.current.push(window.setTimeout(() => setChunkIdx(i + 1), 700 + i * CHUNK_MS));
      });
      const total = 700 + started.chunks.length * CHUNK_MS;
      for (let s = 1; s <= Math.ceil(total / 1000); s++) {
        timers.current.push(window.setTimeout(() => setSeconds(s), s * 1000));
      }
      timers.current.push(window.setTimeout(() => finishRef.current(), total + 400));
    } catch (err) {
      if (cancelled.current) return;
      setFailure(
        err instanceof ApiError && err.status === 0
          ? 'Cannot reach the KALASETU server. Start it with `npm run dev:api`.'
          : (err as Error).message,
      );
      setPhase('error');
    }
  }, [clearTimers, lang]);

  const reset = () => {
    clearTimers();
    sessionId.current = null;
    setPhase('idle');
    setChunks([]);
    setChunkIdx(0);
    setSeconds(0);
    setStep(0);
    setTranslation('');
    setExtracted({});
    setDraft(null);
    setFailure(null);
  };

  const fieldCount = Object.keys(extracted).length;
  const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <>
      <PageHead
        eyebrow="Step 1 of 3 · Voice input"
        title="Voice Studio"
        sub="Tap the microphone and describe your product the way you would to a customer standing in front of you. There is no script and no form to fill."
        actions={
          <>
            <Badge tone="neutral" className="!h-9 !px-3.5">
              <Cpu className="size-3.5" /> Runs offline
            </Badge>
            <Badge tone="sky" className="!h-9 !px-3.5">
              <Languages className="size-3.5" /> Listening in {langName}
            </Badge>
          </>
        }
      />

      <PageBody className="space-y-6">
        {status === 'offline' && (
          <Card className="flex items-start gap-3 border-l-4 !border-l-marigold-500 p-4">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-marigold-600" />
            <p className="text-[12.5px] leading-relaxed text-mud-500">
              The server is not reachable, so the voice pipeline cannot run. Start it with{' '}
              <code className="rounded bg-cream-200 px-1.5 py-0.5 font-mono text-[11.5px]">npm run dev:api</code>{' '}
              (or <code className="rounded bg-cream-200 px-1.5 py-0.5 font-mono text-[11.5px]">npm run dev:all</code> for both).
            </p>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* ── Recorder ── */}
          <Card className="relative flex flex-col overflow-hidden !bg-ink-900 !ring-ink-800 p-8">
            <div className="absolute -right-20 -bottom-20 size-72 rounded-full bg-clay-700/25 blur-3xl" />

            <div className="relative flex flex-1 flex-col items-center justify-center py-6">
              <button
                onClick={phase === 'recording' ? finish : (phase === 'idle' || phase === 'error') ? start : undefined}
                disabled={phase === 'processing'}
                className={`relative grid size-32 place-items-center rounded-full transition-all cursor-pointer disabled:cursor-default ${
                  phase === 'recording' ? 'bg-clay-500 scale-105'
                  : phase === 'done' ? 'bg-leaf-500'
                  : phase === 'error' ? 'bg-clay-600'
                  : 'bg-clay-500 hover:scale-105'
                }`}
              >
                {phase === 'recording' && (
                  <>
                    <span className="absolute inset-0 rounded-full bg-clay-500 animate-pulse-ring" />
                    <span className="absolute inset-0 rounded-full bg-clay-500 animate-pulse-ring" style={{ animationDelay: '0.7s' }} />
                  </>
                )}
                {phase === 'processing' ? <Loader2 className="relative size-11 animate-spin text-white" />
                  : phase === 'done' ? <Check className="relative size-12 text-white" strokeWidth={2.5} />
                  : phase === 'error' ? <RotateCcw className="relative size-11 text-white" />
                  : phase === 'recording' ? <Square className="relative size-9 fill-white text-white" />
                  : <Mic className="relative size-12 text-white" />}
              </button>

              <p className="mt-6 font-display text-[19px] font-600 text-cream-50">
                {phase === 'idle' && 'बोलकर शुरू करें'}
                {phase === 'recording' && 'सुन रहे हैं…'}
                {phase === 'processing' && 'AI समझ रहा है…'}
                {phase === 'done' && 'AI ने समझ लिया'}
                {phase === 'error' && 'फिर कोशिश करें'}
              </p>
              <p className="mt-1 max-w-xs text-center text-[12.5px] text-ink-400">
                {phase === 'idle' && 'Tap to start · अपनी भाषा में बताएं आप क्या बनाते हैं'}
                {phase === 'recording' && `Recording · ${mmss} · tap again to stop`}
                {phase === 'processing' && 'Running speech, language and extraction models'}
                {phase === 'done' && 'Review the extracted details on the right'}
                {phase === 'error' && failure}
              </p>

              <div className="mt-8 flex h-16 w-full max-w-sm items-center justify-center gap-[3px]">
                {Array.from({ length: 44 }).map((_, i) => {
                  const live = phase === 'recording';
                  const h = 18 + Math.abs(Math.sin(i * 0.55)) * 62 + (i % 5) * 4;
                  return (
                    <span
                      key={i}
                      className={`w-[3px] rounded-full origin-center transition-all duration-300 ${
                        live ? 'bg-marigold-500 animate-bar' : phase === 'done' ? 'bg-leaf-500/45' : 'bg-ink-700'
                      }`}
                      style={{ height: `${live || phase === 'done' ? h : 10 + (i % 6) * 4}%`, animationDelay: `${(i % 9) * 90}ms` }}
                    />
                  );
                })}
              </div>

              {phase !== 'idle' && (
                <button onClick={reset}
                        className="mt-7 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-400 hover:text-cream-100 transition cursor-pointer">
                  <RotateCcw className="size-3.5" /> Record again
                </button>
              )}
            </div>

            <div className="relative mt-8 min-h-28 rounded-2xl bg-ink-800 p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-500">Live transcript</p>
              {transcript ? (
                <>
                  <p className="mt-3 font-display text-[17px] leading-[1.6] text-cream-50">
                    {transcript}
                    {phase === 'recording' && <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-marigold-500 align-middle" />}
                  </p>
                  {translation && (
                    <p className="mt-3 border-t border-ink-700 pt-3 text-[12.5px] italic leading-relaxed text-ink-400">
                      {translation}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-3 text-[13.5px] text-ink-500">
                  Your words will appear here as you speak — in your own script.
                </p>
              )}
            </div>
          </Card>

          {/* ── Pipeline + extraction ── */}
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-clay-500" />
                  <h2 className="text-[13px] font-bold uppercase tracking-[0.1em] text-ink-900">Pipeline</h2>
                </div>
                {phase === 'done' && <Badge tone="leaf"><Check className="size-3" /> Complete</Badge>}
              </div>
              <div className="mt-5 space-y-4">
                {stages.map((s, i) => {
                  const active = step === i && phase === 'processing';
                  const done = step > i;
                  return (
                    <div key={s.key} className="flex items-start gap-3.5">
                      <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold transition-colors ${
                        done ? 'bg-leaf-500 text-white' : active ? 'bg-clay-500 text-white' : 'bg-cream-200 text-mud-400'
                      }`}>
                        {done ? <Check className="size-3.5" strokeWidth={3} />
                          : active ? <Loader2 className="size-3.5 animate-spin" /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className={`text-[13.5px] font-semibold ${done || active ? 'text-ink-900' : 'text-mud-400'}`}>{s.label}</p>
                          <span
                            className="rounded bg-cream-200 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-mud-400"
                            title={`Produced from an authored script. Built to accept ${s.plannedProvider}.`}
                          >
                            {s.plannedProvider} planned
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11.5px] text-mud-400">{s.sub}</p>
                        {(active || done) && (
                          <div className="mt-2"><Bar value={done ? 100 : 55} tone={done ? '#1E8A6E' : '#C85C36'} height={4} /></div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-bold uppercase tracking-[0.1em] text-ink-900">Extracted details</h2>
                {phase === 'done' && (
                  <Badge tone="leaf"><Check className="size-3" /> {fieldCount} fields</Badge>
                )}
              </div>

              {phase === 'done' && draft ? (
                <>
                  <dl className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    {Object.entries(extracted).map(([k, v], i) => (
                      <div key={k} className="animate-rise rounded-xl bg-cream-100 px-4 py-3 ring-1 ring-cream-200"
                           style={{ animationDelay: `${i * 60}ms` }}>
                        <dt className="text-[11px] font-semibold text-mud-400">{k}</dt>
                        <dd className="mt-0.5 text-[13.5px] font-semibold leading-snug text-ink-900">{v.value}</dd>
                        <dd className="text-[11.5px] text-mud-400">{v.local}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-marigold-100 px-4 py-3">
                    <Info className="mt-0.5 size-3.5 shrink-0 text-marigold-600" />
                    <p className="text-[12px] leading-relaxed text-marigold-600">
                      Anything the transcript did not cover is filled from your profile and cluster
                      data — you can edit every field in the next step.
                    </p>
                  </div>

                  <Button onClick={() => nav('/artisan/catalogue')} variant="accent" full size="lg" className="mt-5">
                    <Camera className="size-4" /> Add photo &amp; review listing <ArrowRight className="size-4" />
                  </Button>
                </>
              ) : (
                <div className="mt-5 space-y-2.5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-14 rounded-xl bg-cream-100 ring-1 ring-cream-200" />
                  ))}
                  <p className="pt-2 text-center text-[12.5px] text-mud-400">
                    {phase === 'error'
                      ? 'The pipeline could not finish. Tap the microphone to try again.'
                      : 'Product details will appear here once you finish speaking.'}
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>

        <Card className="p-6">
          <h3 className="text-[13px] font-bold uppercase tracking-[0.1em] text-ink-900">What to say</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { t: 'What you made', d: '“I make bamboo baskets” — the object and the craft.' },
              { t: 'How you made it', d: 'Material, technique, how long one piece takes.' },
              { t: 'What it costs', d: 'Say a rough price. AI compares it against the market.' },
            ].map((t) => (
              <div key={t.t} className="rounded-xl bg-cream-100 p-4 ring-1 ring-cream-200">
                <p className="text-[13.5px] font-semibold text-ink-900">{t.t}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-mud-500">{t.d}</p>
              </div>
            ))}
          </div>
        </Card>
      </PageBody>
    </>
  );
}
