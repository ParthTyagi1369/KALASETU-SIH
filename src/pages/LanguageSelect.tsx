import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Globe, Check, ArrowRight, Volume2 } from 'lucide-react';
import { LANGUAGES } from '../lib/registry';
import { useStore } from '../lib/store';
import { Button } from '../components/ui';
import { Logo } from '../components/Logo';

export default function LanguageSelect() {
  const { lang, setLang } = useStore();
  const [picked, setPicked] = useState(lang);
  const nav = useNavigate();

  const go = () => { setLang(picked); nav('/artisan'); };

  return (
    <div className="min-h-screen bg-ink-900 flex flex-col">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -left-40 -top-40 size-[520px] rounded-full bg-ink-700/40 blur-3xl" />
        <div className="absolute -right-40 bottom-0 size-[520px] rounded-full bg-clay-700/25 blur-3xl" />
      </div>

      <header className="relative flex h-20 items-center px-6 lg:px-10">
        <Logo invert />
        <button onClick={() => nav('/')}
                className="ml-auto text-[13px] font-semibold text-ink-400 hover:text-cream-100 transition">
          Skip for now →
        </button>
      </header>

      <main className="relative flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-3xl">
          <div className="text-center animate-rise">
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-ink-800 ring-1 ring-ink-700 shadow-lift">
              <Globe className="size-7 text-marigold-500" />
            </span>
            <h1 className="mt-6 font-display text-[34px] sm:text-[42px] font-600 leading-tight tracking-tight text-cream-50">
              अपनी भाषा चुनें
            </h1>
            <p className="mt-1.5 text-[15px] text-ink-400">Choose your language</p>
            <p className="mx-auto mt-4 max-w-md text-[13px] leading-relaxed text-ink-500">
              Everything after this — the voice studio, your listings, scheme matches and buyer
              messages — will be in the language you pick.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {LANGUAGES.map((l, i) => {
              const on = picked === l.code;
              return (
                <button
                  key={l.code}
                  onClick={() => setPicked(l.code)}
                  className={`group relative animate-rise rounded-2xl px-4 py-5 text-left transition-all cursor-pointer ring-1 ${
                    on
                      ? 'bg-cream-50 ring-marigold-500 shadow-lift scale-[1.02]'
                      : 'bg-ink-800 ring-ink-700 hover:bg-ink-700 hover:ring-ink-600'
                  }`}
                  style={{ animationDelay: `${i * 35}ms` }}
                >
                  {on && (
                    <span className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-leaf-500">
                      <Check className="size-3 text-white" strokeWidth={3.5} />
                    </span>
                  )}
                  <span className={`block font-display text-[24px] font-600 leading-tight ${on ? 'text-ink-900' : 'text-cream-50'}`}>
                    {l.native}
                  </span>
                  <span className={`mt-1 block text-[12.5px] font-medium ${on ? 'text-mud-500' : 'text-ink-400'}`}>
                    {l.english}
                  </span>
                  <span className={`mt-2 flex items-center gap-1 text-[10.5px] ${on ? 'text-mud-400' : 'text-ink-500'}`}>
                    <Volume2 className="size-3" /> {l.speakers} speakers
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col items-center gap-3">
            <Button onClick={go} size="lg" variant="accent" className="w-full sm:w-auto sm:min-w-64">
              आगे बढ़ें · Continue <ArrowRight className="size-4" />
            </Button>
            <p className="text-[12px] text-ink-500">
              Speech recognition powered by Bhashini · you can change this any time
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
