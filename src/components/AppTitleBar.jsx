import React, { useState } from 'react';
import { Menu, Copy, Check, Play, AlertTriangle, ShieldCheck, Settings } from 'lucide-react';
import { shortenHash } from '../utils/hash.js';

export default function AppTitleBar({
  activeView,
  tree,
  isTampered,
  onOpenMobileMenu,
  onRunDemo,
  onOpenSettings,
  t,
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopyRoot() {
    if (!tree?.root?.hash) return;
    try {
      await navigator.clipboard.writeText(tree.root.hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <header className="app-topbar-surface flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200 lg:hidden"
          aria-label="Open module sidebar"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0 leading-tight">
          <h1 className="truncate text-sm font-bold text-white sm:text-base">
            {t(`view_${activeView}`)}
          </h1>
          <p className="hidden truncate text-[11px] text-slate-400 sm:block">
            {t(`sub_${activeView}`)}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {tree && !tree.isEmpty && (
          <button
            type="button"
            onClick={handleCopyRoot}
            title={`Copy full Merkle Root: ${tree.root.hash}`}
            className={`hidden items-center gap-2 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition md:inline-flex ${
              isTampered
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                : 'border-slate-700/90 bg-slate-900/80 text-cyan-200 hover:border-cyan-400/50'
            }`}
          >
            {isTampered ? (
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span className="text-slate-400">{t('root')}:</span>
            <span>{shortenHash(tree.root.hash, 6, 5)}</span>
            {copied ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3 text-slate-400" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          title={t('view_settings')}
          aria-label={t('view_settings')}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
            activeView === 'settings'
              ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-300'
              : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200'
          }`}
        >
          <Settings className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onRunDemo}
          disabled={!tree || tree.isEmpty}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Play className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('runDemo')}</span>
          <span className="sm:hidden">{t('demoShort')}</span>
        </button>
      </div>
    </header>
  );
}
