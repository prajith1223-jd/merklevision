import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Palette,
  Languages,
  Trash2,
  RotateCcw,
  Check,
  AlertTriangle,
  CheckCircle2,
  HardDrive,
} from 'lucide-react';
import { LANGUAGES, THEMES } from '../data/i18n.js';

export default function SettingsPanel({
  theme,
  onSelectTheme,
  language,
  onSelectLanguage,
  transactionCount,
  hasBaseline,
  onClearTransactions,
  onResetAllData,
  t,
}) {
  const [confirmAction, setConfirmAction] = useState(null); // 'clear' | 'reset' | null
  const [statusMessage, setStatusMessage] = useState(null);

  const currentThemeObj = THEMES.find((item) => item.id === theme) || THEMES[0];
  const currentLangObj = LANGUAGES.find((item) => item.code === language) || LANGUAGES[0];

  function handleConfirm() {
    if (confirmAction === 'clear') {
      onClearTransactions();
      setStatusMessage({ type: 'info', text: t('actionCleared') });
    } else if (confirmAction === 'reset') {
      onResetAllData();
      setStatusMessage({ type: 'success', text: t('actionReset') });
    }
    setConfirmAction(null);
    setTimeout(() => setStatusMessage(null), 4000);
  }

  return (
    <section id="settings" className="space-y-5">
      {statusMessage && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </motion.div>
      )}

      {/* 1. Theme Selection */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3 border-b border-slate-800/80 pb-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
            <Palette className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-white">{t('settingsThemeTitle')}</h2>
            <p className="mt-0.5 text-xs text-slate-400">{t('settingsThemeDesc')}</p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {THEMES.map((option) => {
            const isSelected = theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onSelectTheme(option.id)}
                className={`group rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/35'
                    : 'border-slate-800 bg-slate-950/50 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {option.swatches.map((hex, idx) => (
                      <span
                        key={idx}
                        className="h-5 w-5 rounded-md border border-white/15 shadow-sm"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                      <Check className="h-3 w-3" />
                      {t('settingsActive')}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-white">{option.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Language Selection */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3 border-b border-slate-800/80 pb-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300">
            <Languages className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-white">{t('settingsLangTitle')}</h2>
            <p className="mt-0.5 text-xs text-slate-400">{t('settingsLangDesc')}</p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LANGUAGES.map((lang) => {
            const isSelected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code)}
                className={`rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-purple-400 bg-purple-500/15 ring-1 ring-purple-400/35'
                    : 'border-slate-800 bg-slate-950/50 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-purple-300">
                    {lang.code}
                  </span>
                  {isSelected && (
                    <Check className="h-4 w-4 text-purple-300" />
                  )}
                </div>
                <p className="mt-2.5 text-sm font-bold text-white">{lang.nativeName}</p>
                <p className="text-xs text-slate-400">{lang.name}</p>
                <p className="mt-1 text-[11px] text-slate-500">{lang.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Clear Data & Storage */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3 border-b border-slate-800/80 pb-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
            <HardDrive className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-white">{t('settingsDataTitle')}</h2>
            <p className="mt-0.5 text-xs text-slate-400">{t('settingsDataDesc')}</p>
          </div>
        </div>

        {/* Stored Summary Row */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">
              {t('transactionsLabel')}
            </span>
            <p className="mt-0.5 font-mono text-sm font-bold text-cyan-300">
              {transactionCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">
              {t('baselineSaved')}
            </span>
            <p className="mt-0.5 text-sm font-semibold text-slate-200">
              {hasBaseline ? t('yes') : t('no')}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">
              {t('savedTheme')}
            </span>
            <p className="mt-0.5 text-sm font-semibold text-slate-200">
              {currentThemeObj.name}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">
              {t('savedLang')}
            </span>
            <p className="mt-0.5 text-sm font-semibold text-slate-200">
              {currentLangObj.nativeName}
            </p>
          </div>
        </div>

        {/* Inline Confirmation Prompt */}
        {confirmAction && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-500/45 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div>
                <p className="text-sm font-semibold text-amber-200">{t('confirmTitle')}</p>
                <p className="text-xs text-slate-300">
                  {confirmAction === 'clear' ? t('clearTxDesc') : t('resetAppDesc')}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                {t('confirmCancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                {confirmAction === 'clear' ? t('confirmProceed') : t('confirmReset')}
              </button>
            </div>
          </motion.div>
        )}

        {/* Destructive / Reset Action Rows */}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-950/10 p-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-white">{t('clearTxTitle')}</h3>
              <p className="mt-0.5 text-xs text-slate-400">{t('clearTxDesc')}</p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction('clear')}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('clearTxBtn')}
            </button>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-950/10 p-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-white">{t('resetAppTitle')}</h3>
              <p className="mt-0.5 text-xs text-slate-400">{t('resetAppDesc')}</p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction('reset')}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('resetAppBtn')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
