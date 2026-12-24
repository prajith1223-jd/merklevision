import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  RotateCcw,
  Eraser,
  ShieldCheck,
  Sparkles,
  Play,
  ListPlus,
  FileText,
} from 'lucide-react';
import { shortenHash } from '../utils/hash.js';

const PRESET_COUNTS = [1, 2, 3, 4, 5, 8];

export default function TransactionInput({
  transactions,
  tree,
  baselineTxMap,
  selectedTxId,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onResetSample,
  onClearAll,
  onLoadPreset,
  onSelectTransaction,
  onVerifyTransaction,
  onBulkDemonstrate,
  onStartDemonstration,
  t,
}) {
  const [inputMode, setInputMode] = useState('single');
  const [newTxText, setNewTxText] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [inputError, setInputError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');

  const leafHashByTxId = {};
  if (tree && !tree.isEmpty) {
    tree.levels[0].forEach((node) => {
      if (!node.isDuplicate && node.txId) {
        leafHashByTxId[node.txId] = node;
      }
    });
  }

  function handleAdd(e) {
    e.preventDefault();
    const trimmed = newTxText.trim();
    if (!trimmed) {
      setInputError('Please enter transaction data before adding.');
      return;
    }
    setInputError('');
    onAddTransaction(trimmed);
    setNewTxText('');
  }

  function handleBulkSubmit(e) {
    e.preventDefault();
    const lines = bulkText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setInputError('Paste or enter at least one transaction (one per line).');
      return;
    }
    setInputError('');
    onBulkDemonstrate(lines);
  }

  function switchMode(mode) {
    setInputMode(mode);
    setInputError('');
    if (mode === 'bulk' && !bulkText.trim() && transactions.length > 0) {
      setBulkText(transactions.map((t) => t.data).join('\n'));
    }
  }

  function startEdit(tx) {
    setEditingId(tx.id);
    setEditingText(tx.data);
  }

  function saveEdit(id) {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    onEditTransaction(id, trimmed);
    setEditingId(null);
    setEditingText('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingText('');
  }

  return (
    <div className="glass-panel flex flex-col rounded-2xl p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3.5">
        <div>
          <h3 className="text-base font-semibold text-white">{t('txHeading')}</h3>
          <p className="text-xs text-slate-400">
            {transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}
            {transactions.length > 1 && transactions.length % 2 === 1 && (
              <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                Odd count — final hash duplicated
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetSample}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200"
            title="Restore default 4 BTC transactions"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('resetBtn')}
          </button>
          <button
            type="button"
            onClick={onClearAll}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
            title="Clear all transactions"
          >
            <Eraser className="h-3.5 w-3.5" />
            {t('clearBtn')}
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
          <Sparkles className="h-3 w-3 text-purple-400" />
          {t('presets')}
        </span>
        {PRESET_COUNTS.map((count) => (
          <button
            key={count}
            type="button"
            onClick={() => onLoadPreset(count)}
            className={`rounded-md border px-2 py-0.5 text-[11px] font-mono transition ${transactions.length === count
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
          >
            {count} tx
          </button>
        ))}
      </div>

      {/* Input Mode Tabs */}
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
        <button
          type="button"
          onClick={() => switchMode('single')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${inputMode === 'single'
              ? 'bg-slate-800 text-cyan-200 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
            }`}
        >
          <ListPlus className="h-3.5 w-3.5" />
          {t('singleEntry')}
        </button>
        <button
          type="button"
          onClick={() => switchMode('bulk')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${inputMode === 'bulk'
              ? 'bg-slate-800 text-purple-200 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
            }`}
        >
          <FileText className="h-3.5 w-3.5" />
          {t('bulkPaste')}
        </button>
      </div>

      {/* Add Transaction Form / Bulk Paste Form */}
      {inputMode === 'single' ? (
        <form onSubmit={handleAdd} className="mt-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTxText}
              onChange={(e) => {
                setNewTxText(e.target.value);
                if (inputError) setInputError('');
              }}
              placeholder="e.g. Eve pays Frank 3 BTC"
              className="min-w-0 flex-1 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-3.5 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              {t('addBtn')}
            </button>
          </div>
          {inputError && <p className="mt-1.5 text-xs text-rose-400">{inputError}</p>}
        </form>
      ) : (
        <form onSubmit={handleBulkSubmit} className="mt-3 space-y-2">
          <textarea
            value={bulkText}
            onChange={(e) => {
              setBulkText(e.target.value);
              if (inputError) setInputError('');
            }}
            rows={4}
            placeholder={'Alice pays Bob 10 BTC\nBob pays Charlie 5 BTC\nCharlie pays David 2 BTC'}
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 font-mono text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-purple-400/70 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
          {inputError && <p className="text-xs text-rose-400">{inputError}</p>}
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-cyan-500/15 transition hover:brightness-110"
          >
            <Play className="h-3.5 w-3.5" />
            {t('buildAndDemo')}
          </button>
        </form>
      )}

      {/* Transaction List */}
      <div className="mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1">
        <AnimatePresence initial={false}>
          {transactions.length === 0 ? (
            <motion.div
              key="empty-tx"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-xl border border-dashed border-slate-700/80 bg-slate-950/40 px-4 py-8 text-center"
            >
              <p className="text-sm font-medium text-slate-300">{t('noTxYet')}</p>
              <p className="mt-1 text-xs text-slate-500">
                {t('noTxHint')}
              </p>
            </motion.div>
          ) : (
            transactions.map((tx, idx) => {
              const leafNode = leafHashByTxId[tx.id];
              const isEditing = editingId === tx.id;
              const isSelected = selectedTxId === tx.id;
              const isModified =
                baselineTxMap &&
                baselineTxMap[tx.id] !== undefined &&
                baselineTxMap[tx.id] !== tx.data;

              return (
                <motion.div
                  key={tx.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  className={`rounded-xl border p-3 transition ${isModified
                      ? 'border-rose-500/45 bg-rose-950/20'
                      : isSelected
                        ? 'border-cyan-400/50 bg-cyan-950/20'
                        : 'border-slate-800/90 bg-slate-900/55 hover:border-slate-700'
                    }`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit(tx.id);
                          if (e.key === 'Escape') cancelEdit();
                        }}
                        autoFocus
                        className="w-full rounded-lg border border-cyan-500/50 bg-slate-950 px-2.5 py-1.5 text-sm text-white focus:outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(tx.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-500"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectTransaction(tx.id, leafNode?.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                            H{idx + 1}
                          </span>
                          <span className="truncate text-sm font-medium text-slate-100">
                            {tx.data}
                          </span>
                          {isModified && (
                            <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                              MODIFIED
                            </span>
                          )}
                        </div>
                        {leafNode && (
                          <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                            {shortenHash(leafNode.hash, 10, 8)}
                          </p>
                        )}
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onVerifyTransaction(tx.id)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-500/15 hover:text-emerald-300"
                          title="Generate Merkle Proof"
                          aria-label={`Verify transaction ${idx + 1}`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(tx)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-cyan-500/15 hover:text-cyan-300"
                          title="Edit transaction"
                          aria-label={`Edit transaction ${idx + 1}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                          title="Delete transaction"
                          aria-label={`Delete transaction ${idx + 1}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Primary CTA to Launch Illustrated Step-by-Step Walkthrough */}
      {transactions.length > 0 && (
        <button
          type="button"
          onClick={onStartDemonstration}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-purple-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-100 transition hover:border-cyan-400 hover:from-cyan-500/30 hover:to-purple-500/30"
        >
          <Play className="h-3.5 w-3.5 text-cyan-300" />
          {t('demonstrateCta')}
        </button>
      )}
    </div>
  );
}
