import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from './Logo';
import { useStore } from '../lib/store';

/**
 * Holds the app back until `/api/bootstrap` resolves.
 *
 * The pages read lookup tables synchronously (`artisanById` inside JSX), so
 * nothing may render until the registry is filled. If the server cannot be
 * reached the store falls back to the bundled dataset and this shows a dismissible
 * banner instead of blocking — the demo still runs, and it says why.
 */
export function Boot({ children }: { children: ReactNode }) {
  const { status, error, reload } = useStore();

  if (status === 'loading') {
    return (
      <div className="grid min-h-screen place-items-center bg-cream-100 px-6">
        <div className="text-center">
          <div className="flex justify-center"><Logo /></div>
          <div className="mt-8 inline-flex items-center gap-2.5 text-[13.5px] font-medium text-mud-500">
            <Loader2 className="size-4 animate-spin text-clay-500" />
            Loading the marketplace…
          </div>
          <p className="mt-2 text-[12px] text-mud-400">
            बाज़ार तैयार हो रहा है
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {status === 'offline' && (
        <div className="sticky top-0 z-50 flex flex-wrap items-center gap-x-3 gap-y-1.5 bg-marigold-100 px-5 py-2.5 text-[12.5px] text-marigold-600">
          <AlertTriangle className="size-3.5 shrink-0" />
          <span className="font-semibold">Offline demo data</span>
          <span className="text-marigold-600/80">{error}</span>
          <button
            onClick={() => void reload()}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white/70 px-2.5 py-1 font-semibold hover:bg-white cursor-pointer"
          >
            <RefreshCw className="size-3" /> Retry
          </button>
        </div>
      )}
      {children}
    </>
  );
}
