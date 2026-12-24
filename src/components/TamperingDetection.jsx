import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  ShieldAlert,
  BookmarkCheck,
  Zap,
} from 'lucide-react';

function HighlightedRootDiff({ referenceHash, targetHash }) {
  if (!targetHash) return <span>—</span>;
  const ref = (referenceHash || '').toLowerCase();
  const tgt = targetHash.toLowerCase();

  return (
    <span className="break-all font-mono text-xs leading-relaxed">
      {tgt.split('').map((char, idx) => {
        const differs = ref && ref[idx] !== char;
        return (
          <span
            key={idx}
            className={differs ? 'rounded-[2px] bg-rose-500/25 text-rose-300' : 'text-emerald-300/90'}
          >
            {char}
          </span>
        );
      })}
    </span>
  );
}

export default function TamperingDetection({
  transactions,
  tree,
  baselineTree,
  baselineTransactions,
  diff,
  onEditTransaction,
  onCaptureBaseline,
  onRestoreBaseline,
}) {
  const [selectedTamperTxId, setSelectedTamperTxId] = useState(null);

  const effectiveTx = useMemo(() => {
    if (!transactions.length) return null;
    return transactions.find((t) => t.id === selectedTamperTxId) || transactions[1] || transactions[0];
  }, [transactions, selectedTamperTxId]);

  function handleQuickTamper() {
    if (!effectiveTx) return;
    // Toggle a subtle 1-character or amount mutation so the avalanche effect is unmistakable
    if (effectiveTx.data.includes(' BTC')) {
      const updated = effectiveTx.data.replace(/(\d+(?:\.\d+)?) BTC/, (match, num) => {
        const n = Number(num);
        const mutated = n >= 100 ? Math.max(1, n / 100) : n * 10;
        return `${mutated} BTC`;
      });
      onEditTransaction(effectiveTx.id, updated === effectiveTx.data ? `${effectiveTx.data}!` : updated);
    } else if (effectiveTx.data.endsWith('.')) {
      onEditTransaction(effectiveTx.id, effectiveTx.data.slice(0, -1));
    } else {
      onEditTransaction(effectiveTx.id, `${effectiveTx.data}.`);
    }
  }

  const hasBaseline = baselineTree && !baselineTree.isEmpty;
  const isTampered = Boolean(diff?.hasBaseline && (diff.rootChanged || diff.structureChanged));

  return (
    <section id="tamper" className="space-y-4">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">
            Avalanche Effect Lab
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Tampering Detection
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Edit even a single character in any transaction below to watch its SHA-256 hash change,
            cascade up every parent node, and invalidate the original Merkle Root.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCaptureBaseline}
            disabled={!tree || tree.isEmpty}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <BookmarkCheck className="h-3.5 w-3.5" />
            Save Current as Baseline
          </button>
          <button
            type="button"
            onClick={onRestoreBaseline}
            disabled={!hasBaseline || !isTampered}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/75 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Baseline
          </button>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        {/* Status Banner */}
        <motion.div
          key={String(isTampered)}
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            !hasBaseline || !tree || tree.isEmpty
              ? 'border-slate-700/70 bg-slate-900/50'
              : isTampered
                ? 'border-rose-500/45 bg-rose-500/10'
                : 'border-emerald-500/35 bg-emerald-500/10'
          }`}
        >
          <div className="flex items-start gap-3">
            {isTampered ? (
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-400" />
            ) : (
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
            )}
            <div>
              <p
                className={`text-base font-bold ${
                  isTampered ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {!hasBaseline || !tree || tree.isEmpty
                  ? 'No baseline comparison available'
                  : isTampered
                    ? 'Tampering Detected — Merkle Root Mismatch!'
                    : 'Tree Integrity Intact — Matches Baseline Root'}
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                {isTampered
                  ? `${diff.changedNodeIds.size} node(s) changed across the tree. Affected nodes are highlighted in red above.`
                  : 'Modify any transaction below (or in the Visualizer) to simulate an unauthorized change.'}
              </p>
            </div>
          </div>

          {isTampered && (
            <div className="flex shrink-0 items-center gap-3 font-mono text-xs">
              <div className="rounded-xl border border-rose-500/30 bg-slate-950/70 px-3 py-1.5 text-center">
                <span className="block text-[10px] uppercase text-slate-400">Bits Flipped</span>
                <span className="font-bold text-rose-300">
                  {diff.bitDiff.changedBits}/256 ({diff.bitDiff.percentage}%)
                </span>
              </div>
              <div className="rounded-xl border border-rose-500/30 bg-slate-950/70 px-3 py-1.5 text-center">
                <span className="block text-[10px] uppercase text-slate-400">Hex Changed</span>
                <span className="font-bold text-amber-300">
                  {diff.hexDiff.changedChars}/64 ({diff.hexDiff.percentage}%)
                </span>
              </div>
            </div>
          )}
        </motion.div>

        {/* Inline Transaction Tamper Control */}
        {effectiveTx && (
          <div className="mt-5 rounded-xl border border-slate-800/90 bg-slate-950/55 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <span className="text-sm font-semibold text-white">Modify a Transaction</span>
              </div>
              <button
                type="button"
                onClick={handleQuickTamper}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
              >
                <Zap className="h-3.5 w-3.5" />
                Simulate Tamper
              </button>
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <select
                  value={effectiveTx.id}
                  onChange={(e) => setSelectedTamperTxId(e.target.value)}
                  aria-label="Choose transaction to tamper"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-rose-400/70 focus:outline-none"
                >
                  {transactions.map((tx, idx) => (
                    <option key={tx.id} value={tx.id}>
                      Tx {idx + 1}: {tx.data}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-8">
                <input
                  type="text"
                  value={effectiveTx.data}
                  onChange={(e) => onEditTransaction(effectiveTx.id, e.target.value)}
                  aria-label="Edit selected transaction to test tampering"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-rose-400/70 focus:outline-none"
                />
              </div>
            </div>
            {baselineTransactions && (
              <p className="mt-2 text-xs text-slate-500">
                Original baseline value:{' '}
                <span className="font-mono text-slate-300">
                  {baselineTransactions.find((t) => t.id === effectiveTx.id)?.data || '(not in baseline)'}
                </span>
              </p>
            )}
          </div>
        )}

        {/* Old vs New Root Comparison */}
        {hasBaseline && tree && !tree.isEmpty && (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/25 bg-slate-950/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                Original Baseline Merkle Root
              </p>
              <p className="mt-2 break-all font-mono text-xs leading-relaxed text-emerald-200">
                {baselineTree.root.hash}
              </p>
              <p className="mt-2 text-[11px] text-slate-500">
                {baselineTree.leafCount} transactions at snapshot
              </p>
            </div>

            <div
              className={`rounded-xl border bg-slate-950/70 p-4 ${
                isTampered ? 'border-rose-500/40' : 'border-slate-800'
              }`}
            >
              <p
                className={`text-[11px] font-semibold uppercase tracking-wider ${
                  isTampered ? 'text-rose-400' : 'text-cyan-400'
                }`}
              >
                Current Merkle Root {isTampered ? '(Diffs Highlighted)' : '(Identical)'}
              </p>
              <div className="mt-2">
                <HighlightedRootDiff
                  referenceHash={baselineTree.root.hash}
                  targetHash={tree.root.hash}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                {tree.leafCount} transactions currently active
              </p>
            </div>
          </div>
        )}

        {/* Educational Explanation */}
        <div className="mt-5 grid gap-3 rounded-xl border border-slate-800/80 bg-slate-900/45 p-4 md:grid-cols-3">
          <div>
            <p className="text-xs font-semibold text-cyan-300">1. Avalanche Effect</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Changing a single digit, space, or letter flips roughly 50% of the output bits of
              SHA-256 unpredictably.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-purple-300">2. Upward Cascade</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Because every parent hashes its two children together, the altered leaf forces every
              ancestor up to the root to change.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-rose-300">3. Instant Detection</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Unrelated branches stay unchanged, yet comparing just the single 64-character root
              immediately exposes tampering.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
