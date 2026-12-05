import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard, Mic, Package, Landmark, TrendingUp, Inbox,
  Search, Heart, ShoppingBag, Menu, X, Globe, ShieldCheck, ChevronRight,
} from 'lucide-react';
import { Logo } from './Logo';
import { useStore } from '../lib/store';
import { ME } from '../lib/registry';
import { ArtisanAvatar } from './CraftArt';
import { Badge, Button } from './ui';

/* ══════════════════════════ CUSTOMER / PUBLIC SITE ══════════════════════ */

const PUBLIC_NAV = [
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/orders',      label: 'My Orders' },
  { to: '/wishlist',    label: 'Wishlist' },
];

export function CustomerLayout() {
  const { wishlist } = useStore();
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-cream-100">
      <header className="sticky top-0 z-50 border-b border-cream-300/70 bg-cream-50/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-5 lg:px-8">
          <Logo />

          <nav className="hidden md:flex items-center gap-1">
            {PUBLIC_NAV.map((n) => (
              <NavLink
                key={n.to} to={n.to}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${
                    isActive ? 'text-ink-900 bg-cream-200' : 'text-mud-500 hover:text-ink-800 hover:bg-cream-200/60'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/marketplace"
              className="hidden sm:flex h-10 w-56 lg:w-72 items-center gap-2.5 rounded-xl bg-white px-3.5 ring-1 ring-cream-300 text-mud-400 text-[13px] hover:ring-cream-400 transition"
            >
              <Search className="size-4 shrink-0" />
              <span className="truncate">Search crafts, artisans, products…</span>
            </Link>

            <Link to="/wishlist"
                  className="relative grid size-10 place-items-center rounded-xl text-ink-700 hover:bg-cream-200 transition">
              <Heart className="size-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid size-4.5 place-items-center rounded-full bg-clay-500 text-[10px] font-bold text-white">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Button to="/artisan" size="sm" variant="primary" className="hidden sm:inline-flex">
              Artisan Console
              <ChevronRight className="size-3.5" />
            </Button>

            <button onClick={() => setOpen((o) => !o)}
                    className="md:hidden grid size-10 place-items-center rounded-xl text-ink-700 hover:bg-cream-200">
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="md:hidden border-t border-cream-300 bg-cream-50 px-5 py-3 space-y-1">
            {PUBLIC_NAV.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)}
                    className={`block rounded-lg px-3 py-2.5 text-sm font-semibold ${
                      loc.pathname === n.to ? 'bg-cream-200 text-ink-900' : 'text-mud-600'
                    }`}>
                {n.label}
              </Link>
            ))}
            <Link to="/artisan" onClick={() => setOpen(false)}
                  className="block rounded-lg bg-ink-800 px-3 py-2.5 text-sm font-semibold text-cream-50">
              Artisan Console →
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>
      <SiteFooter />
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-cream-300 bg-cream-50">
      <div className="mx-auto max-w-7xl px-5 lg:px-8 py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-mud-500">
              A voice-first bridge between India's traditional artisans and the market — built for
              Smart India Hackathon 2026 by Team Stellar Minds.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge tone="leaf"><ShieldCheck className="size-3" /> Verified artisans</Badge>
              <Badge tone="gold">12 languages</Badge>
            </div>
          </div>
          {[
            { h: 'Explore', l: ['Marketplace', 'Craft stories', 'Artisan clusters', 'Bulk enquiry'] },
            { h: 'For artisans', l: ['Voice studio', 'Government schemes', 'Market insights', 'Collection points'] },
            { h: 'References', l: ['PM Vishwakarma', 'Bharat TULIP', 'eSARAS', 'myScheme'] },
          ].map((c) => (
            <div key={c.h}>
              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-900">{c.h}</h4>
              <ul className="mt-3.5 space-y-2.5">
                {c.l.map((i) => (
                  <li key={i}><span className="text-[13px] text-mud-500 hover:text-clay-500 cursor-pointer transition-colors">{i}</span></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-cream-300 pt-6">
          <p className="text-[12px] text-mud-400">
            Problem Statement SIH26090 · Smart Digital Platform for Artisans · Prototype with mock data
          </p>
          <p className="font-display text-[13px] italic text-mud-500">Speak. Create. Discover. Sell.</p>
        </div>
      </div>
    </footer>
  );
}

/* ═════════════════════════════ ARTISAN CONSOLE ══════════════════════════ */

const ARTISAN_NAV = [
  { to: '/artisan',           label: 'Dashboard',   icon: LayoutDashboard, end: true },
  { to: '/artisan/voice',     label: 'Voice Studio', icon: Mic },
  { to: '/artisan/products',  label: 'My Products',  icon: Package },
  { to: '/artisan/schemes',   label: 'Schemes',      icon: Landmark },
  { to: '/artisan/markets',   label: 'Markets & Pricing', icon: TrendingUp },
  { to: '/artisan/orders',    label: 'Orders & Enquiries', icon: Inbox },
];

export function ArtisanLayout() {
  const { langLabel, enquiries } = useStore();
  const [open, setOpen] = useState(false);
  const newCount = enquiries.filter((e) => e.status === 'new').length;

  return (
    <div className="min-h-screen bg-cream-100 lg:flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-60 w-[264px] shrink-0 bg-ink-900 flex flex-col
                    transition-transform lg:static lg:translate-x-0
                    ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo to="/artisan" invert />
          <button onClick={() => setOpen(false)} className="lg:hidden text-ink-400 hover:text-cream-100">
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {ARTISAN_NAV.map((n) => (
            <NavLink
              key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold transition-all ${
                  isActive
                    ? 'bg-ink-700 text-cream-50 shadow-[inset_3px_0_0_var(--color-marigold-500)]'
                    : 'text-ink-400 hover:bg-ink-800 hover:text-cream-200'
                }`
              }
            >
              <n.icon className="size-[17px] shrink-0" />
              {n.label}
              {n.to === '/artisan/orders' && newCount > 0 && (
                <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-clay-500 px-1.5 text-[10px] font-bold text-white">
                  {newCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 space-y-3">
          <Link to="/language"
                className="flex items-center gap-2.5 rounded-xl bg-ink-800 px-3.5 py-2.5 text-[13px] font-semibold text-ink-400 hover:text-cream-100 transition">
            <Globe className="size-4" /> {langLabel}
            <span className="ml-auto text-[11px] text-ink-500">Change</span>
          </Link>

          <div className="rounded-xl bg-ink-800 p-3.5">
            <div className="flex items-center gap-3">
              <ArtisanAvatar motif={ME.motif} name={ME.name} className="size-10" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-cream-100">{ME.name}</p>
                <p className="truncate text-[11px] text-ink-400">{ME.village}, {ME.state}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 rounded-full bg-ink-700 overflow-hidden">
                <div className="h-full rounded-full bg-leaf-500" style={{ width: `${ME.trustScore}%` }} />
              </div>
              <span className="text-[11px] font-bold text-leaf-500 tabular-nums">{ME.trustScore}</span>
            </div>
            <p className="mt-1.5 text-[10.5px] text-ink-500">Trust score · Verified artisan</p>
          </div>

          <Link to="/marketplace"
                className="block rounded-xl px-3.5 py-2 text-center text-[12px] font-semibold text-ink-400 hover:text-cream-100 transition">
            View public marketplace →
          </Link>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-50 bg-ink-900/50 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex-1 min-w-0">
        <div className="lg:hidden sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-cream-300 bg-cream-50/90 px-4 backdrop-blur-xl">
          <button onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-lg hover:bg-cream-200">
            <Menu className="size-5 text-ink-800" />
          </button>
          <Logo to="/artisan" />
        </div>
        <Outlet />
      </div>
    </div>
  );
}

export { ShoppingBag };
