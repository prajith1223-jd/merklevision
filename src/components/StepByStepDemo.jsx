import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  FastForward,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
  Download,
  Sparkles,
  ArrowRight,
  GitCommitHorizontal,
} from 'lucide-react';
import { shortenHash } from '../utils/hash.js';

/**
 * Derive an ordered, deterministic list of step-by-step construction steps
 * directly from a computed Merkle Tree object.
 */
export function buildDemoSteps(tree) {
  if (!tree || tree.isEmpty) return [];

  const steps = [];
  let stepNumber = 1;

  for (let lvl = 0; lvl < tree.levels.length; lvl += 1) {
    const levelNodes = tree.levels[lvl];
    for (let idx = 0; idx < levelNodes.length; idx += 1) {
      const node = levelNodes[idx];

      if (lvl === 0) {
        if (node.isDuplicate) {
          const sourceNode = tree.nodeMap[node.duplicateOfId];
          steps.push({
            id: `step-${node.id}`,
            stepNumber: stepNumber++,
            kind: 'duplicate',
            level: lvl,
            title: `Duplicate final leaf ${sourceNode?.label || 'hash'} → ${node.label}`,
            subtitle: `Odd number of nodes at Level ${lvl}. Duplicate the last hash so every parent hashes exactly 2 children.`,
            formula: `${node.label} = ${sourceNode?.label}`,
            inputDisplay: `Copy of ${sourceNode?.label} hash`,
            inputRaw: node.hash,
            outputHash: node.hash,
            activeNodeId: node.id,
            leftChildId: null,
            rightChildId: null,
            duplicateSourceId: node.duplicateOfId,
            isRoot: false,
          });
        } else {
          steps.push({
            id: `step-${node.id}`,
            stepNumber: stepNumber++,
            kind: 'leaf',
            level: lvl,
            title: node.isRoot
              ? `Hash single transaction → ${node.label} (Merkle Root)`
              : `Hash Transaction ${node.txIndex + 1} → ${node.label}`,
            subtitle: `Apply SHA-256 directly to the raw transaction text to produce its 256-bit leaf hash.`,
            formula: `${node.label} = SHA256("${node.rawData}")`,
            inputDisplay: node.rawData,
            inputRaw: node.rawData,
            outputHash: node.hash,
            activeNodeId: node.id,
            leftChildId: null,
            rightChildId: null,
            duplicateSourceId: null,
            isRoot: node.isRoot,
          });
        }
      } else if (node.isDuplicate) {
        const sourceNode = tree.nodeMap[node.duplicateOfId];
        steps.push({
          id: `step-${node.id}`,
          stepNumber: stepNumber++,
          kind: 'duplicate',
          level: lvl,
          title: `Duplicate final hash ${sourceNode?.label || ''} → ${node.label}`,
          subtitle: `Odd number of nodes at Level ${lvl}. Duplicate the last hash to form a complete pair.`,
          formula: `${node.label} = ${sourceNode?.label}`,
          inputDisplay: `Copy of ${sourceNode?.label} hash`,
          inputRaw: node.hash,
          outputHash: node.hash,
          activeNodeId: node.id,
          leftChildId: null,
          rightChildId: null,
          duplicateSourceId: node.duplicateOfId,
          isRoot: false,
        });
      } else {
        const left = tree.nodeMap[node.leftChildId];
        const right = tree.nodeMap[node.rightChildId];
        steps.push({
          id: `step-${node.id}`,
          stepNumber: stepNumber++,
          kind: node.isRoot ? 'root' : 'combine',
          level: lvl,
          title: node.isRoot
            ? `Compute Final Merkle Root (${node.label})`
            : `Combine ${left?.label} + ${right?.label} → ${node.label}`,
          subtitle: node.isRoot
            ? `Concatenate the final two subtree hashes in left-to-right order and hash with SHA-256 to obtain the Merkle Root.`
            : `Concatenate left child (${left?.label}) and right child (${right?.label}) hashes, then compute SHA-256.`,
          formula: node.isRoot
            ? `Merkle Root = SHA256(${left?.label} + ${right?.label})`
            : `${node.label} = SHA256(${left?.label} + ${right?.label})`,
          inputDisplay: `${shortenHash(left?.hash, 8, 6)} + ${shortenHash(right?.hash, 8, 6)}`,
          leftHash: left?.hash || '',
          rightHash: right?.hash || '',
          leftLabel: left?.label || '',
          rightLabel: right?.label || '',
          inputRaw: `${left?.hash || ''}${right?.hash || ''}`,
          outputHash: node.hash,
          activeNodeId: node.id,
          leftChildId: node.leftChildId,
          rightChildId: node.rightChildId,
          duplicateSourceId: null,
          isRoot: node.isRoot,
        });
      }
    }
  }

  return steps;
}

export default function StepByStepDemo({
  tree,
  steps,
  activeStepIndex,
  isPlaying,
  playbackSpeed,
  demoActive,
  onTogglePlay,
  onSelectStep,
  onSpeedChange,
  onResetDemo,
  onJumpToFinal,
  onExitDemo,
}) {
  const [copiedKey, setCopiedKey] = useState(null);

  const currentStep =
    activeStepIndex !== null && steps[activeStepIndex]
      ? steps[activeStepIndex]
      : null;

  const isAtFinal = steps.length > 0 && activeStepIndex === steps.length - 1;
  const totalSha256Ops = useMemo(
    () => steps.filter((s) => s.kind !== 'duplicate').length,
    [steps]
  );

  async function handleCopy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleExportReport() {
    if (!tree || tree.isEmpty) return;
    const lines = [
      'MerkleVision — Step-by-Step Merkle Tree Calculation Report',
      '==========================================================',
      `Date: ${new Date().toLocaleString()}`,
      `Transactions: ${tree.leafCount}`,
      `Tree Height (levels): ${tree.height}`,
      `Odd Duplicates Created: ${tree.duplicatedCount}`,
      `Total SHA-256 Operations: ${totalSha256Ops}`,
      '',
      'INPUT TRANSACTIONS:',
      ...tree.transactions.map((tx, idx) => `  Tx ${idx + 1}: ${tx.data}`),
      '',
      'STEP-BY-STEP PROCESS:',
    ];

    steps.forEach((step) => {
      lines.push('');
      lines.push(`Step ${step.stepNumber} [Level ${step.level}]: ${step.title}`);
      lines.push(`  Formula: ${step.formula}`);
      if (step.kind === 'combine' || step.kind === 'root') {
        lines.push(`  Left (${step.leftLabel}):  ${step.leftHash}`);
        lines.push(`  Right (${step.rightLabel}): ${step.rightHash}`);
      } else if (step.kind === 'leaf') {
        lines.push(`  Input Text: "${step.inputRaw}"`);
      } else {
        lines.push('  Action: Duplicated final hash for odd-sized level');
      }
      lines.push(`  Result:  ${step.outputHash}`);
    });

    lines.push('');
    lines.push('==========================================================');
    lines.push(`FINAL MERKLE ROOT: ${tree.root.hash}`);
    lines.push('==========================================================');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `merkle-tree-report-${tree.leafCount}tx.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  if (!tree || tree.isEmpty) {
    return null;
  }

  const progressPct =
    activeStepIndex === null
      ? 0
      : Math.round(((activeStepIndex + 1) / steps.length) * 100);

  return (
    <section id="demonstration" className="space-y-4">
      {/* Header + Controls */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Guided Walkthrough &amp; Result
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Step-by-Step Process &amp; Final Answer
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Play through every SHA-256 hash computation from raw transactions up to the Final
            Merkle Root. The SVG tree above highlights each active node and its inputs live.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportReport}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/75 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
        >
          <Download className="h-3.5 w-3.5" />
          Export Report (.txt)
        </button>
      </div>

      {/* Prominent Final Answer Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-[#0b1630]/95 via-[#0e1532]/95 to-[#161030]/95 p-5 shadow-xl shadow-cyan-950/30 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Final Answer · Merkle Root
              </span>
              <span className="text-xs text-slate-400">
                Computed from {tree.leafCount} {tree.leafCount === 1 ? 'transaction' : 'transactions'}
              </span>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 break-all rounded-xl border border-cyan-500/30 bg-[#04070f]/90 px-3.5 py-2.5 font-mono text-xs text-cyan-200 sm:text-sm">
                {tree.root.hash}
              </div>
              <button
                type="button"
                onClick={() => handleCopy(tree.root.hash, 'final-root')}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-cyan-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-500/40 transition hover:bg-cyan-500/30"
              >
                {copiedKey === 'final-root' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Root
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Summary Stats */}
          <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 px-3 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400">Leaves</span>
              <span className="font-mono text-sm font-bold text-cyan-300">{tree.leafCount}</span>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 px-3 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400">Levels</span>
              <span className="font-mono text-sm font-bold text-purple-300">{tree.height}</span>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 px-3 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400">SHA-256 Ops</span>
              <span className="font-mono text-sm font-bold text-blue-300">{totalSha256Ops}</span>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 px-3 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400">Duplicates</span>
              <span className="font-mono text-sm font-bold text-amber-300">{tree.duplicatedCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Player Toolbar */}
      <div className="glass-panel mt-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-cyan-500/20 transition hover:brightness-110"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying
                ? 'Pause Demo'
                : isAtFinal
                  ? 'Replay Demo'
                  : activeStepIndex === null
                    ? 'Start Demonstration'
                    : 'Resume Demo'}
            </button>

            <button
              type="button"
              onClick={() =>
                onSelectStep(
                  activeStepIndex === null ? 0 : Math.max(0, activeStepIndex - 1)
                )
              }
              disabled={activeStepIndex === null || activeStepIndex <= 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-2 text-xs text-slate-200 transition hover:border-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous step"
            >
              <SkipBack className="h-3.5 w-3.5" />
              Prev
            </button>

            <button
              type="button"
              onClick={() =>
                onSelectStep(
                  activeStepIndex === null
                    ? 0
                    : Math.min(steps.length - 1, activeStepIndex + 1)
                )
              }
              disabled={isAtFinal}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-2 text-xs text-slate-200 transition hover:border-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next step"
            >
              Next
              <SkipForward className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onJumpToFinal}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <FastForward className="h-3.5 w-3.5" />
              Final Answer
            </button>

            {demoActive && (
              <button
                type="button"
                onClick={onExitDemo}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-2 text-xs text-slate-300 transition hover:border-slate-500"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Show Full Tree
              </button>
            )}
          </div>

          {/* Speed Control */}
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span>Speed:</span>
            {[
              { label: '0.75×', ms: 1900 },
              { label: '1×', ms: 1300 },
              { label: '2×', ms: 650 },
            ].map((opt) => (
              <button
                key={opt.ms}
                type="button"
                onClick={() => onSpeedChange(opt.ms)}
                className={`rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                  playbackSpeed === opt.ms
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-purple-400" />
              {currentStep
                ? `Step ${currentStep.stepNumber} of ${steps.length} · Level ${currentStep.level}`
                : `${steps.length} total step(s) ready — click Start Demonstration or select any step below`}
            </span>
            <span className="font-mono text-cyan-300">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Active Step Spotlight */}
        <AnimatePresence mode="wait">
          {currentStep && (
            <motion.div
              key={currentStep.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className={`mt-4 rounded-xl border p-4 ${
                currentStep.kind === 'root'
                  ? 'border-cyan-400/50 bg-cyan-950/25'
                  : currentStep.kind === 'duplicate'
                    ? 'border-amber-500/45 bg-amber-950/20'
                    : 'border-purple-500/35 bg-purple-950/15'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300 ring-1 ring-cyan-500/30">
                    STEP {currentStep.stepNumber}
                  </span>
                  <h3 className="text-sm font-bold text-white sm:text-base">
                    {currentStep.title}
                  </h3>
                </div>
                <span className="font-mono text-xs text-purple-300">
                  {currentStep.formula}
                </span>
              </div>

              <p className="mt-1.5 text-xs text-slate-300">{currentStep.subtitle}</p>

              <div className="mt-3 grid gap-3 lg:grid-cols-12 lg:items-center">
                <div className="rounded-lg border border-slate-800 bg-[#04070f] p-3 lg:col-span-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    {currentStep.kind === 'leaf'
                      ? 'Input Transaction String'
                      : currentStep.kind === 'duplicate'
                        ? 'Duplicated Source Hash'
                        : 'Concatenated Child Hashes (Left + Right)'}
                  </p>
                  {currentStep.kind === 'combine' || currentStep.kind === 'root' ? (
                    <div className="mt-1.5 space-y-1 font-mono text-[11px]">
                      <p className="break-all text-slate-300">
                        <span className="text-cyan-400">L ({currentStep.leftLabel}):</span>{' '}
                        {currentStep.leftHash}
                      </p>
                      <p className="break-all text-slate-300">
                        <span className="text-purple-400">R ({currentStep.rightLabel}):</span>{' '}
                        {currentStep.rightHash}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 break-all font-mono text-xs text-slate-200">
                      {currentStep.kind === 'leaf' ? `"${currentStep.inputRaw}"` : currentStep.inputRaw}
                    </p>
                  )}
                </div>

                <div className="hidden justify-center lg:col-span-1 lg:flex">
                  <ArrowRight className="h-5 w-5 text-cyan-400" />
                </div>

                <div className="rounded-lg border border-cyan-500/35 bg-[#04070f] p-3 lg:col-span-6">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                      {currentStep.kind === 'duplicate'
                        ? 'Resulting Duplicate Hash'
                        : currentStep.isRoot
                          ? 'Final Merkle Root Output (SHA-256)'
                          : 'SHA-256 Output Hash'}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopy(currentStep.outputHash, currentStep.id)}
                      className="inline-flex items-center gap-1 text-[10px] text-cyan-300 hover:text-cyan-200"
                    >
                      {copiedKey === currentStep.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 break-all font-mono text-xs text-emerald-300">
                    {currentStep.outputHash}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Complete Numbered Step List */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <GitCommitHorizontal className="h-4 w-4 text-cyan-400" />
              All Calculation Steps ({steps.length})
            </h3>
            <span className="text-[11px] text-slate-500">Click any step to illustrate it on the tree</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, idx) => {
              const isActive = activeStepIndex === idx;
              const isDone = activeStepIndex !== null && idx < activeStepIndex;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  className={`rounded-xl border p-3 text-left transition ${
                    isActive
                      ? 'border-cyan-400 bg-cyan-500/15 shadow-sm shadow-cyan-500/20'
                      : isDone
                        ? 'border-emerald-500/30 bg-emerald-950/15 hover:border-emerald-400/50'
                        : step.isRoot
                          ? 'border-purple-500/35 bg-purple-950/15 hover:border-purple-400/60'
                          : 'border-slate-800/80 bg-slate-950/55 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        isActive
                          ? 'bg-cyan-400 text-slate-950'
                          : step.kind === 'duplicate'
                            ? 'bg-amber-500/20 text-amber-300'
                            : step.isRoot
                              ? 'bg-purple-500/25 text-purple-200'
                              : isDone
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Step {step.stepNumber}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">Level {step.level}</span>
                  </div>

                  <p className="mt-1.5 truncate text-xs font-semibold text-slate-100">
                    {step.title}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-cyan-300/90">
                    → {shortenHash(step.outputHash, 8, 6)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
