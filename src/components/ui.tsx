import { type ReactNode, type ButtonHTMLAttributes, createContext, useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

/* ─────────────────────────────── Button ──────────────────────────────── */

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'dark';
type Size = 'sm' | 'md' | 'lg';

const VARIANT: Record<Variant, string> = {
  primary: 'bg-ink-800 text-cream-50 hover:bg-ink-900 shadow-soft',
  accent:  'bg-clay-500 text-white hover:bg-clay-600 shadow-soft',
  outline: 'bg-white/70 text-ink-800 ring-1 ring-cream-300 hover:bg-white hover:ring-cream-400',
  ghost:   'text-ink-600 hover:bg-cream-200/70',
  dark:    'bg-leaf-500 text-white hover:bg-leaf-600 shadow-soft',
};
const SIZE: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-13 px-7 text-[15px] gap-2.5 rounded-xl',
};

const base =
  'inline-flex items-center justify-center font-semibold transition-all duration-150 ' +
  'active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-600 cursor-pointer';

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant; size?: Size; to?: string; full?: boolean;
}

export function Button({ variant = 'primary', size = 'md', to, full, className = '', children, ...rest }: BtnProps) {
  const cls = `${base} ${VARIANT[variant]} ${SIZE[size]} ${full ? 'w-full' : ''} ${className}`;
  if (to) return <Link to={to} className={cls}>{children}</Link>;
  return <button className={cls} {...rest}>{children}</button>;
}

/* ──────────────────────────────── Card ───────────────────────────────── */

export function Card({ className = '', children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-card bg-white ring-1 ring-cream-300/80 shadow-soft ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, sub, right }: { eyebrow?: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-clay-500 mb-1.5">{eyebrow}</p>
        )}
        <h2 className="font-display text-2xl md:text-[28px] font-600 tracking-tight text-ink-900">{title}</h2>
        {sub && <p className="text-sm text-mud-500 mt-1.5 max-w-2xl leading-relaxed">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

/* ──────────────────────────────── Badge ──────────────────────────────── */

const TONE = {
  neutral: 'bg-cream-200 text-mud-600 ring-cream-300',
  clay:    'bg-clay-50 text-clay-600 ring-clay-100',
  leaf:    'bg-leaf-100 text-leaf-600 ring-leaf-100',
  gold:    'bg-marigold-100 text-marigold-600 ring-marigold-300/60',
  ink:     'bg-ink-800 text-cream-100 ring-ink-700',
  sky:     'bg-ink-800/5 text-ink-600 ring-ink-400/25',
};
export type Tone = keyof typeof TONE;

export function Badge({ tone = 'neutral', className = '', children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${TONE[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Chip({
  active, onClick, children, className = '',
}: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-4 h-9 text-[13px] font-semibold transition-all cursor-pointer ring-1 ${
        active
          ? 'bg-ink-800 text-cream-50 ring-ink-800 shadow-soft'
          : 'bg-white/70 text-mud-600 ring-cream-300 hover:ring-cream-400 hover:text-ink-800'
      } ${className}`}
    >
      {children}
    </button>
  );
}

/* ─────────────────────────────── Progress ────────────────────────────── */

export function MatchRing({ value, size = 52 }: { value: number; size?: number }) {
  const r = (size - 7) / 2;
  const c = 2 * Math.PI * r;
  const tone = value >= 90 ? '#1E8A6E' : value >= 78 ? '#E09E2B' : '#C85C36';
  return (
    <div className="relative shrink-0 grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F3EADB" strokeWidth="5.5" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth="5.5"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * value) / 100}
          style={{ transition: 'stroke-dashoffset .9s cubic-bezier(.16,1,.3,1)' }}
        />
      </svg>
      <span className="absolute text-[12px] font-bold text-ink-900 tabular-nums">{value}</span>
    </div>
  );
}

export function Bar({ value, tone = '#C85C36', height = 6 }: { value: number; tone?: string; height?: number }) {
  return (
    <div className="w-full rounded-full bg-cream-200 overflow-hidden" style={{ height }}>
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${Math.min(100, value)}%`, background: tone }}
      />
    </div>
  );
}

/** Compact bar sparkline used on dashboard stat cards. */
export function Spark({ data, tone = '#C85C36', className = '' }: { data: number[]; tone?: string; className?: string }) {
  const max = Math.max(...data);
  return (
    <div className={`flex items-end gap-[3px] h-9 ${className}`}>
      {data.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-[2px] transition-all"
          style={{ height: `${Math.max(12, (v / max) * 100)}%`, background: tone, opacity: 0.25 + (i / data.length) * 0.75 }}
        />
      ))}
    </div>
  );
}

/* ──────────────────────────────── Tabs ───────────────────────────────── */

export function Tabs<T extends string>({
  tabs, value, onChange, className = '',
}: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={`inline-flex gap-1 rounded-xl bg-cream-200/80 p-1 ring-1 ring-cream-300 ${className}`}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`relative rounded-lg px-4 h-9 text-[13px] font-semibold transition-all cursor-pointer ${
            value === t.id ? 'bg-white text-ink-900 shadow-soft' : 'text-mud-500 hover:text-ink-700'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
              value === t.id ? 'bg-cream-200 text-mud-600' : 'bg-cream-300/70 text-mud-500'
            }`}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ─────────────────────────── Field primitives ────────────────────────── */

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[12px] font-bold uppercase tracking-[0.08em] text-mud-500 mb-2">{label}</span>
      {children}
      {hint && <span className="block text-[12px] text-mud-400 mt-1.5">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'w-full rounded-xl bg-cream-50 ring-1 ring-cream-300 px-4 py-3 text-sm text-ink-900 ' +
  'placeholder:text-mud-400 focus:outline-none focus:ring-2 focus:ring-ink-600 focus:bg-white transition';

/* ──────────────────────────────── Toast ──────────────────────────────── */

const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastHost({ children }: { children: ReactNode }) {
  const [msgs, setMsgs] = useState<{ id: number; text: string }[]>([]);
  const push = (text: string) => {
    const id = Date.now() + Math.random();
    setMsgs((m) => [...m, { id, text }]);
    setTimeout(() => setMsgs((m) => m.filter((x) => x.id !== id)), 3200);
  };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-6 left-1/2 z-100 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none">
        {msgs.map((m) => (
          <div key={m.id}
               className="animate-rise flex items-center gap-2.5 rounded-full bg-ink-900 px-5 py-3 text-sm font-medium text-cream-100 shadow-lift">
            <span className="grid size-5 place-items-center rounded-full bg-leaf-500"><Check className="size-3.5 text-white" strokeWidth={3} /></span>
            {m.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ──────────────────────────── Misc helpers ───────────────────────────── */

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export const compact = (n: number) =>
  n >= 100000 ? (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L'
  : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k'
  : String(n);

export function Stars({ value, size = 14, className = '' }: { value: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20"
             fill={value >= i - 0.5 ? '#E09E2B' : '#E9DCC6'}>
          <path d="M10 1.6l2.47 5.2 5.53.78-4 4.05.95 5.77L10 14.7l-4.95 2.7.95-5.77-4-4.05 5.53-.78z" />
        </svg>
      ))}
    </span>
  );
}

export function Empty({ icon, title, sub, action }: { icon: ReactNode; title: string; sub: string; action?: ReactNode }) {
  return (
    <div className="motif-grid rounded-card ring-1 ring-cream-300 bg-cream-50/60 py-16 px-6 text-center">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-white ring-1 ring-cream-300 text-mud-400 shadow-soft">
        {icon}
      </div>
      <h3 className="font-display text-lg font-600 text-ink-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-mud-500 leading-relaxed">{sub}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
