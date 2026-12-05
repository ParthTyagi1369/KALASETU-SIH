import type { CraftMotif } from '../data/types';

/**
 * Generated craft artwork. Every product image in KALASETU is drawn as an
 * inline SVG so the prototype renders identically offline and never shows a
 * broken tile. Each motif has its own palette and a block-print backdrop.
 */

type Palette = { bg1: string; bg2: string; ink: string; accent: string; light: string };

const PALETTES: Record<CraftMotif, Palette> = {
  bamboo:    { bg1: '#EFE3CB', bg2: '#D9C49B', ink: '#6B4F2A', accent: '#8F6B33', light: '#FBF4E5' },
  pottery:   { bg1: '#DCE7F3', bg2: '#A9C2E0', ink: '#1E3E77', accent: '#2E5CA8', light: '#F4F8FD' },
  textile:   { bg1: '#F3D9D2', bg2: '#DFA394', ink: '#8C2F27', accent: '#B8452F', light: '#FCEFEA' },
  jewellery: { bg1: '#E4EFE4', bg2: '#B6D3BC', ink: '#1E5B44', accent: '#C89A3C', light: '#F5FBF5' },
  wood:      { bg1: '#F5E2CE', bg2: '#E0B48C', ink: '#7A3B21', accent: '#C1553A', light: '#FDF3E9' },
  painting:  { bg1: '#F7E7C8', bg2: '#E5C489', ink: '#6E3B14', accent: '#C0782A', light: '#FDF6E7' },
  metal:     { bg1: '#EDE2CC', bg2: '#CBAE7E', ink: '#5C4218', accent: '#9A7328', light: '#FAF4E7' },
  leather:   { bg1: '#F4E3CE', bg2: '#DCB98C', ink: '#6E4520', accent: '#A9702F', light: '#FCF3E7' },
};

function Motif({ m, p }: { m: CraftMotif; p: Palette }) {
  const s = { fill: 'none', stroke: p.ink, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

  switch (m) {
    case 'bamboo':
      return (
        <g {...s}>
          <path d="M62 96 q38 -16 76 0 l-9 52 q-29 12 -58 0 Z" fill={p.light} />
          <path d="M62 96 q38 -16 76 0" strokeWidth="3.4" />
          <path d="M67 112 q33 12 66 0M70 128 q30 11 60 0" opacity=".7" />
          <path d="M84 96 v50M100 90 v58M116 96 v50" opacity=".55" />
          <path d="M56 96 q44 -22 88 0" strokeWidth="3.4" stroke={p.accent} />
          <path d="M138 92 q16 -18 10 -34 q-16 8 -18 26" fill={p.light} stroke={p.accent} strokeWidth="2" />
          <path d="M144 60 q-4 16 -6 32" stroke={p.accent} strokeWidth="1.4" opacity=".7" />
        </g>
      );
    case 'pottery':
      return (
        <g {...s}>
          <path d="M74 82 q26 -10 52 0 l6 12 q-8 8 -32 8 t-32 -8 Z" fill={p.light} />
          <path d="M68 102 q-10 34 8 48 q24 14 48 0 q18 -14 8 -48" fill={p.light} />
          <path d="M68 102 q-10 34 8 48 q24 14 48 0 q18 -14 8 -48" />
          <circle cx="100" cy="126" r="13" stroke={p.accent} strokeWidth="2" />
          <path d="M100 113 v26M87 126 h26" stroke={p.accent} strokeWidth="1.6" opacity=".8" />
          <path d="M78 112 q4 -6 8 0M114 112 q4 -6 8 0" stroke={p.accent} strokeWidth="1.6" />
        </g>
      );
    case 'textile':
      return (
        <g {...s}>
          <path d="M56 74 h88 v72 h-88 Z" fill={p.light} />
          <path d="M56 74 h88 v72 h-88 Z" strokeWidth="3" />
          <path d="M56 90 h88M56 106 h88M56 122 h88M56 138 h88" opacity=".45" strokeWidth="1.5" />
          <path d="M72 74 v72M88 74 v72M104 74 v72M120 74 v72M136 74 v72" opacity=".3" strokeWidth="1.2" />
          <path d="M56 74 h88 v14 h-88 Z" fill={p.accent} stroke="none" opacity=".85" />
          <path d="M56 132 h88 v14 h-88 Z" fill={p.accent} stroke="none" opacity=".85" />
          <path d="M64 110 l8 -8 8 8 -8 8 Z M96 110 l8 -8 8 8 -8 8 Z M128 110 l8 -8 8 8 -8 8 Z"
                fill={p.accent} stroke="none" opacity=".55" />
        </g>
      );
    case 'jewellery':
      return (
        <g {...s}>
          <path d="M78 66 h44M100 66 v14" strokeWidth="2.6" />
          <path d="M72 108 q6 -30 28 -30 t28 30 Z" fill={p.light} />
          <path d="M72 108 q6 -30 28 -30 t28 30 Z" />
          <path d="M72 108 h56" strokeWidth="2.6" />
          <circle cx="100" cy="96" r="7" fill={p.accent} stroke="none" />
          <path d="M80 116 v10M90 118 v14M100 120 v18M110 118 v14M120 116 v10" stroke={p.accent} strokeWidth="1.8" />
          <circle cx="80" cy="128" r="3.2" fill={p.accent} stroke="none" />
          <circle cx="90" cy="134" r="3.2" fill={p.accent} stroke="none" />
          <circle cx="100" cy="140" r="3.2" fill={p.accent} stroke="none" />
          <circle cx="110" cy="134" r="3.2" fill={p.accent} stroke="none" />
          <circle cx="120" cy="128" r="3.2" fill={p.accent} stroke="none" />
        </g>
      );
    case 'wood':
      return (
        <g {...s}>
          <rect x="60" y="98" width="80" height="46" rx="6" fill={p.light} />
          <rect x="60" y="98" width="80" height="46" rx="6" strokeWidth="2.8" />
          <path d="M60 116 h80" stroke={p.accent} strokeWidth="2.4" />
          <circle cx="100" cy="130" r="6" stroke={p.accent} strokeWidth="2" />
          <path d="M78 78 a10 10 0 0 1 20 0 v20 h-20 Z" fill={p.accent} stroke="none" opacity=".9" />
          <path d="M78 78 a10 10 0 0 1 20 0 v20 h-20 Z" />
          <circle cx="122" cy="84" r="12" fill={p.light} />
          <circle cx="122" cy="84" r="12" />
          <path d="M122 72 v24M110 84 h24" opacity=".5" strokeWidth="1.5" />
        </g>
      );
    case 'painting':
      return (
        <g {...s}>
          <rect x="54" y="62" width="92" height="96" rx="3" fill={p.light} />
          <rect x="54" y="62" width="92" height="96" rx="3" strokeWidth="3" />
          <rect x="63" y="71" width="74" height="78" rx="2" opacity=".5" strokeWidth="1.4" />
          <circle cx="100" cy="98" r="16" stroke={p.accent} strokeWidth="2.2" />
          <path d="M100 82 v32M84 98 h32" stroke={p.accent} strokeWidth="1.6" opacity=".7" />
          <path d="M74 128 q13 -12 26 0 t26 0" stroke={p.accent} strokeWidth="2" />
          <path d="M74 140 q13 -12 26 0 t26 0" stroke={p.accent} strokeWidth="2" opacity=".6" />
          <path d="M78 84 l-6 -8M122 84 l6 -8" strokeWidth="1.8" opacity=".7" />
        </g>
      );
    case 'metal':
      return (
        <g {...s}>
          <path d="M66 132 v-22 q0 -16 16 -16 h30 q16 0 16 16 v22" fill={p.light} />
          <path d="M66 132 v-22 q0 -16 16 -16 h30 q16 0 16 16 v22" />
          <path d="M72 132 v14M92 132 v14M108 132 v14M128 132 v14" strokeWidth="2.6" />
          <path d="M128 100 q12 -14 6 -26 q-10 4 -12 14" fill={p.light} />
          <path d="M128 100 q12 -14 6 -26 q-10 4 -12 14" />
          <path d="M66 112 q34 -10 62 0" stroke={p.accent} strokeWidth="1.8" opacity=".8" />
          <path d="M66 122 q34 -10 62 0" stroke={p.accent} strokeWidth="1.8" opacity=".6" />
          <path d="M60 118 q-10 6 -4 14" strokeWidth="2" />
        </g>
      );
    case 'leather':
      return (
        <g {...s}>
          <path d="M100 58 q30 8 30 40 q0 34 -30 48 q-30 -14 -30 -48 q0 -32 30 -40 Z" fill={p.light} />
          <path d="M100 58 q30 8 30 40 q0 34 -30 48 q-30 -14 -30 -48 q0 -32 30 -40 Z" />
          <path d="M100 66 v76" opacity=".4" strokeWidth="1.4" />
          <circle cx="100" cy="88" r="9" stroke={p.accent} strokeWidth="2" />
          <circle cx="86" cy="110" r="3.4" fill={p.accent} stroke="none" />
          <circle cx="114" cy="110" r="3.4" fill={p.accent} stroke="none" />
          <circle cx="100" cy="122" r="3.4" fill={p.accent} stroke="none" />
          <path d="M70 96 q-12 -10 -8 -22M130 96 q12 -10 8 -22" stroke={p.accent} strokeWidth="2" />
        </g>
      );
  }
}

export function CraftArt({
  motif, seed = 0, className = '', rounded = true,
}: { motif: CraftMotif; seed?: number; className?: string; rounded?: boolean }) {
  const p = PALETTES[motif];
  const uid = `${motif}-${seed}`;
  // Deterministic per-seed variation: two products sharing a motif still read as
  // different pieces rather than the same tile repeated down the grid.
  const rot = (seed % 5) * 9 - 18;
  const flip = seed % 2 === 1;
  const halo = 60 + (seed % 3) * 7;
  const haloX = 100 + ((seed % 3) - 1) * 6;
  const scale = 16 + (seed % 3) * 3;
  const tint = (seed % 4) * 4 - 6;

  return (
    <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={`g-${uid}`} x1={flip ? '1' : '0'} y1="0" x2={flip ? '0' : '1'} y2="1">
          <stop offset="0%" stopColor={p.bg1} />
          <stop offset="100%" stopColor={p.bg2} />
        </linearGradient>
        <pattern id={`p-${uid}`} width={scale} height={scale} patternUnits="userSpaceOnUse"
                 patternTransform={`rotate(${rot})`}>
          <path d={`M${scale / 2} 2 L${scale - 2} ${scale / 2} L${scale / 2} ${scale - 2} L2 ${scale / 2} Z`}
                fill="none" stroke={p.ink} strokeWidth="0.7" opacity="0.16" />
          <circle cx={scale / 2} cy={scale / 2} r="1.1" fill={p.ink} opacity="0.14" />
        </pattern>
        {rounded && <clipPath id={`c-${uid}`}><rect width="200" height="200" rx="0" /></clipPath>}
      </defs>
      <rect width="200" height="200" fill={`url(#g-${uid})`} />
      <rect width="200" height="200" fill={`url(#p-${uid})`} />
      <circle cx={haloX} cy={104 + tint} r={halo} fill={p.light} opacity="0.44" />
      {seed % 3 === 2 && (
        <circle cx={haloX} cy={104 + tint} r={halo + 9} fill="none" stroke={p.ink} strokeWidth="0.9" opacity="0.14" />
      )}
      <Motif m={motif} p={p} />
      <path d="M0 176 h200" stroke={p.ink} strokeWidth="0.8" opacity="0.12" />
    </svg>
  );
}

/** Small circular avatar for an artisan, derived from their craft motif. */
export function ArtisanAvatar({
  motif, name, className = 'size-11',
}: { motif: CraftMotif; name: string; className?: string }) {
  const p = PALETTES[motif];
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (
    <span
      className={`${className} inline-grid place-items-center rounded-full font-semibold shrink-0 ring-2 ring-white/70`}
      style={{ background: `linear-gradient(135deg, ${p.bg1}, ${p.bg2})`, color: p.ink }}
    >
      <span className="text-[0.78em] tracking-tight">{initials}</span>
    </span>
  );
}

export const motifPalette = (m: CraftMotif) => PALETTES[m];
