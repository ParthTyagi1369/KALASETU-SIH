import { Link } from 'react-router-dom';

export function Logo({ to = '/', invert = false, className = '' }: { to?: string; invert?: boolean; className?: string }) {
  return (
    <Link to={to} className={`group inline-flex items-center gap-2.5 ${className}`}>
      <span className={`grid size-9 place-items-center rounded-[10px] shadow-soft transition-transform group-hover:-rotate-6 ${
        invert ? 'bg-cream-100' : 'bg-ink-800'
      }`}>
        {/* A "setu" (bridge) that doubles as the letter K */}
        <svg viewBox="0 0 32 32" className="size-5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 7v18" stroke={invert ? '#1B2240' : '#FAF5EC'} strokeWidth="2.6" />
          <path d="M11 16l8-9M11 16l8 9" stroke="#E09E2B" strokeWidth="2.6" />
        </svg>
      </span>
      <span className="leading-none">
        <span className={`block font-display text-[19px] font-700 tracking-[-0.02em] ${invert ? 'text-cream-50' : 'text-ink-900'}`}>
          KALASETU
        </span>
        <span className={`block text-[9.5px] font-semibold uppercase tracking-[0.2em] mt-0.5 ${invert ? 'text-ink-400' : 'text-mud-400'}`}>
          कला · सेतु
        </span>
      </span>
    </Link>
  );
}
