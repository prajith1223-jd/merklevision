import React from 'react';
import {
  GitFork,
  ListChecks,
  ShieldCheck,
  ShieldAlert,
  Database,
  BookOpen,
  Lock,
  AlertTriangle,
  X,
  Settings,
} from 'lucide-react';

export const APP_VIEWS = [
  { id: 'workspace', icon: GitFork },
  { id: 'demo', icon: ListChecks },
  { id: 'proof', icon: ShieldCheck },
  { id: 'tamper', icon: ShieldAlert },
  { id: 'explorer', icon: Database },
  { id: 'learn', icon: BookOpen },
  { id: 'settings', icon: Settings },
];

export default function AppSidebar({
  activeView,
  onSelectView,
  tree,
  isTampered,
  mobileOpen,
  onCloseMobile,
  t,
}) {
  const mainViews = APP_VIEWS.filter((item) => item.id !== 'settings');
  const settingsItem = APP_VIEWS.find((item) => item.id === 'settings');

  const sidebarBody = (
    <aside className="app-sidebar-surface flex h-full w-64 shrink-0 flex-col border-r select-none">
      {/* App Identity */}
      <div className="flex h-14 items-center justify-between border-b border-slate-800/80 px-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500/25 via-blue-500/25 to-cyan-500/25 ring-1 ring-cyan-400/40">
            <GitFork className="h-4 w-4 rotate-180 text-cyan-300" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-white">
              Merkle<span className="text-cyan-300">Vision</span>
            </p>
            <p className="text-[10px] font-medium uppercase tracking-widest text-slate-500">
              {t('appTagline')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          {t('modules')}
        </p>
        <nav className="space-y-1" aria-label="Application modules">
          {mainViews.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const showTamperDot = item.id === 'tamper' && isTampered;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile?.();
                }}
                className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 via-blue-500/15 to-purple-500/15 text-white ring-1 ring-cyan-500/35'
                    : 'text-slate-400 hover:bg-slate-900/90 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-300'
                    } ${item.id === 'workspace' ? 'rotate-180' : ''}`}
                  />
                  <span>{t(`view_${item.id}`)}</span>
                </span>
                {showTamperDot && (
                  <span
                    className="h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.9)]"
                    title={t('rootModified')}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Tree Metrics inside Sidebar */}
        <div className="mt-6 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            {t('currentTree')}
          </p>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">{t('transactionsLabel')}</span>
              <span className="font-mono font-semibold text-cyan-300">
                {tree?.leafCount ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">{t('treeLevels')}</span>
              <span className="font-mono font-semibold text-purple-300">
                {tree?.height ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">{t('oddDuplicates')}</span>
              <span className="font-mono font-semibold text-amber-300">
                {tree?.duplicatedCount ?? 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Settings Entry & Engine Status */}
      <div className="space-y-2 border-t border-slate-800/80 p-3">
        {settingsItem && (
          <button
            type="button"
            onClick={() => {
              onSelectView('settings');
              onCloseMobile?.();
            }}
            className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
              activeView === 'settings'
                ? 'bg-gradient-to-r from-cyan-500/20 via-blue-500/15 to-purple-500/15 text-white ring-1 ring-cyan-500/35'
                : 'text-slate-400 hover:bg-slate-900/90 hover:text-slate-200'
            }`}
          >
            <Settings
              className={`h-4 w-4 ${
                activeView === 'settings'
                  ? 'text-cyan-300'
                  : 'text-slate-500 group-hover:text-slate-300'
              }`}
            />
            <span>{t('view_settings')}</span>
          </button>
        )}

        <div
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
            !tree || tree.isEmpty
              ? 'border-slate-800 bg-slate-950/70 text-slate-400'
              : isTampered
                ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                : 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
          }`}
        >
          {isTampered ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
          ) : (
            <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          )}
          <div className="min-w-0 leading-tight">
            <p className="truncate font-semibold">
              {!tree || tree.isEmpty
                ? t('readyNoData')
                : isTampered
                  ? t('rootModified')
                  : t('integrityIntact')}
            </p>
            <p className="truncate text-[10px] opacity-75">{t('localEngine')}</p>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop pinned sidebar */}
      <div className="hidden h-full lg:block">{sidebarBody}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
