import type { ReactNode } from 'react';

export function PageHead({
  eyebrow, title, sub, actions,
}: { eyebrow?: string; title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="border-b border-cream-300 bg-cream-50">
      <div className="mx-auto max-w-6xl px-5 lg:px-8 py-7 lg:py-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            {eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-clay-500 mb-1.5">{eyebrow}</p>
            )}
            <h1 className="font-display text-[26px] lg:text-[32px] font-600 tracking-tight text-ink-900">{title}</h1>
            {sub && <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-mud-500">{sub}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
        </div>
      </div>
    </div>
  );
}

export function PageBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-5 lg:px-8 py-8 lg:py-10 ${className}`}>{children}</div>;
}
