import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle2, Copy, Check, Play } from 'lucide-react';
import AppSidebar, { APP_VIEWS } from './components/AppSidebar.jsx';
import AppTitleBar from './components/AppTitleBar.jsx';
import TransactionInput from './components/TransactionInput.jsx';
import MerkleTreeVisualizer from './components/MerkleTreeVisualizer.jsx';
import StepByStepDemo, { buildDemoSteps } from './components/StepByStepDemo.jsx';
import MerkleProofPanel from './components/MerkleProofPanel.jsx';
import TamperingDetection from './components/TamperingDetection.jsx';
import HashExplorer from './components/HashExplorer.jsx';
import LearningSection from './components/LearningSection.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import { DEFAULT_TRANSACTIONS, createPresetTransactions } from './data/defaultTransactions.js';
import { buildMerkleTree, diffMerkleTrees } from './utils/merkleTree.js';
import { createTranslator } from './data/i18n.js';

const STORAGE_KEYS = {
  theme: 'merklevision-theme',
  language: 'merklevision-lang',
  transactions: 'merklevision-transactions',
};

function loadInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'violet' || saved === 'light') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

function loadInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.language);
    if (saved === 'en' || saved === 'hi' || saved === 'ta' || saved === 'es') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'en';
}

function loadInitialTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.transactions);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((t) => t && typeof t.id === 'string' && typeof t.data === 'string');
      }
    }
  } catch {
    // Fallback to defaults if corrupted
  }
  return DEFAULT_TRANSACTIONS;
}

export default function App() {
  const [activeView, setActiveView] = useState('workspace');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [theme, setTheme] = useState(loadInitialTheme);
  const [language, setLanguage] = useState(loadInitialLanguage);
  const [transactions, setTransactions] = useState(loadInitialTransactions);
  const [tree, setTree] = useState(null);
  const [baselineTransactions, setBaselineTransactions] = useState(() => loadInitialTransactions());
  const [baselineTree, setBaselineTree] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedProofTxId, setSelectedProofTxId] = useState(() => {
    const initial = loadInitialTransactions();
    return initial[Math.min(1, Math.max(0, initial.length - 1))]?.id || null;
  });
  const [activeProofHighlight, setActiveProofHighlight] = useState(null);
  const [hashGenerationTick, setHashGenerationTick] = useState(0);
  const [cryptoError, setCryptoError] = useState('');

  const [demoStepIndex, setDemoStepIndex] = useState(null);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState(1300);
  const [copiedSummaryRoot, setCopiedSummaryRoot] = useState(false);

  const nextIdRef = useRef(
    Math.max(
      5,
      ...loadInitialTransactions().map((tx) => {
        const match = String(tx.id).match(/(\d+)$/);
        return match ? Number(match[1]) + 1 : 1;
      })
    )
  );
  const shouldSyncBaselineRef = useRef(true);
  const autoStartDemoOnBuildRef = useRef(false);
  const mainScrollRef = useRef(null);

  const t = useMemo(() => createTranslator(language), [language]);

  // Apply and persist theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  // Persist language preference
  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
    try {
      localStorage.setItem(STORAGE_KEYS.language, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  // Persist transactions locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // Ignore storage write errors
    }
  }, [transactions]);

  // Build active Merkle Tree asynchronously via Web Crypto API whenever transactions change
  useEffect(() => {
    let cancelled = false;
    async function compute() {
      try {
        setCryptoError('');
        const built = await buildMerkleTree(transactions);
        if (cancelled) return;
        setTree(built);
        setHashGenerationTick((t) => t + 1);

        if (shouldSyncBaselineRef.current) {
          setBaselineTree(built);
          setBaselineTransactions(transactions.map((tx) => ({ ...tx })));
          shouldSyncBaselineRef.current = false;
        }

        setSelectedNodeId((prev) => (prev && built.nodeMap?.[prev] ? prev : null));

        if (autoStartDemoOnBuildRef.current && !built.isEmpty) {
          autoStartDemoOnBuildRef.current = false;
          setSelectedNodeId(null);
          setActiveView('demo');
          setDemoStepIndex(0);
          setDemoPlaying(true);
        } else if (built.isEmpty) {
          setDemoPlaying(false);
          setDemoStepIndex(null);
        }
      } catch (err) {
        if (!cancelled) {
          setCryptoError(err.message || 'Unable to compute SHA-256 hashes.');
        }
      }
    }
    compute();
    return () => {
      cancelled = true;
    };
  }, [transactions]);

  // Clear outdated proof highlight when tree changes
  useEffect(() => {
    setActiveProofHighlight(null);
  }, [tree]);

  // Reset scroll to top when switching modules
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [activeView]);

  const demoSteps = useMemo(() => buildDemoSteps(tree), [tree]);

  // Auto-advance interactive step-by-step demonstration when playing
  useEffect(() => {
    if (!demoPlaying || demoSteps.length === 0) return;
    if (demoStepIndex === null) {
      setDemoStepIndex(0);
      return;
    }
    if (demoStepIndex >= demoSteps.length - 1) {
      setDemoPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setDemoStepIndex((prev) => (prev === null ? 0 : Math.min(prev + 1, demoSteps.length - 1)));
    }, demoSpeed);
    return () => clearTimeout(timer);
  }, [demoPlaying, demoStepIndex, demoSteps.length, demoSpeed]);

  const demoFocus = useMemo(() => {
    if (demoStepIndex === null || !demoSteps[demoStepIndex]) return null;
    const step = demoSteps[demoStepIndex];
    const revealedIds = new Set();
    for (let i = 0; i <= demoStepIndex; i += 1) {
      revealedIds.add(demoSteps[i].activeNodeId);
    }
    return {
      activeNodeId: step.activeNodeId,
      leftChildId: step.leftChildId,
      rightChildId: step.rightChildId,
      duplicateSourceId: step.duplicateSourceId,
      revealedIds,
      stepLabel: `Step ${step.stepNumber}/${demoSteps.length}: ${step.formula}`,
    };
  }, [demoStepIndex, demoSteps]);

  const diff = useMemo(() => diffMerkleTrees(baselineTree, tree), [baselineTree, tree]);

  const baselineTxMap = useMemo(() => {
    const map = {};
    baselineTransactions.forEach((tx) => {
      map[tx.id] = tx.data;
    });
    return map;
  }, [baselineTransactions]);

  const selectedTxIdFromNode = useMemo(() => {
    if (!selectedNodeId || !tree?.nodeMap?.[selectedNodeId]) return null;
    return tree.nodeMap[selectedNodeId].txId || null;
  }, [selectedNodeId, tree]);

  const isTampered = Boolean(diff?.hasBaseline && (diff.rootChanged || diff.structureChanged));

  function handleResetAllData() {
    try {
      localStorage.removeItem(STORAGE_KEYS.theme);
      localStorage.removeItem(STORAGE_KEYS.language);
      localStorage.removeItem(STORAGE_KEYS.transactions);
    } catch {
      // Ignore storage errors
    }
    setTheme('light');
    setLanguage('en');
    shouldSyncBaselineRef.current = true;
    nextIdRef.current = 5;
    setDemoPlaying(false);
    setDemoStepIndex(null);
    setTransactions(DEFAULT_TRANSACTIONS.map((tx) => ({ ...tx })));
    setSelectedProofTxId(DEFAULT_TRANSACTIONS[1].id);
    setSelectedNodeId(null);
  }

  function handleAddTransaction(data) {
    const id = `tx-${nextIdRef.current}`;
    nextIdRef.current += 1;
    setTransactions((prev) => [...prev, { id, data }]);
  }

  function handleEditTransaction(id, newData) {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...tx, data: newData } : tx))
    );
  }

  function handleDeleteTransaction(id) {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
    if (selectedProofTxId === id) {
      setSelectedProofTxId(null);
    }
  }

  function handleResetSample() {
    shouldSyncBaselineRef.current = true;
    nextIdRef.current = 5;
    setDemoPlaying(false);
    setDemoStepIndex(null);
    setTransactions(DEFAULT_TRANSACTIONS.map((tx) => ({ ...tx })));
    setSelectedProofTxId(DEFAULT_TRANSACTIONS[1].id);
    setSelectedNodeId(null);
  }

  function handleClearAll() {
    shouldSyncBaselineRef.current = true;
    setDemoPlaying(false);
    setDemoStepIndex(null);
    setTransactions([]);
    setSelectedNodeId(null);
    setSelectedProofTxId(null);
  }

  function handleLoadPreset(count) {
    const preset = createPresetTransactions(count);
    shouldSyncBaselineRef.current = true;
    nextIdRef.current = preset.length + 1;
    setDemoPlaying(false);
    setDemoStepIndex(null);
    setTransactions(preset);
    setSelectedProofTxId(preset[Math.min(1, preset.length - 1)]?.id || null);
    setSelectedNodeId(null);
  }

  function handleBulkDemonstrate(lines) {
    const created = lines.map((data, index) => ({
      id: `tx-${index + 1}`,
      data,
    }));
    shouldSyncBaselineRef.current = true;
    autoStartDemoOnBuildRef.current = true;
    nextIdRef.current = created.length + 1;
    setTransactions(created);
    setSelectedProofTxId(created[0]?.id || null);
    setSelectedNodeId(null);
    setActiveProofHighlight(null);
  }

  function handleStartDemonstration() {
    if (!demoSteps.length) return;
    setSelectedNodeId(null);
    setActiveProofHighlight(null);
    setActiveView('demo');
    setDemoStepIndex(0);
    setDemoPlaying(true);
  }

  function handleToggleDemoPlay() {
    if (!demoSteps.length) return;
    if (demoPlaying) {
      setDemoPlaying(false);
    } else if (demoStepIndex === null || demoStepIndex >= demoSteps.length - 1) {
      setSelectedNodeId(null);
      setActiveProofHighlight(null);
      setDemoStepIndex(0);
      setDemoPlaying(true);
    } else {
      setDemoPlaying(true);
    }
  }

  function handleSelectDemoStep(idx) {
    setDemoPlaying(false);
    setSelectedNodeId(null);
    setActiveProofHighlight(null);
    setDemoStepIndex(idx);
  }

  function handleJumpToFinal() {
    if (!demoSteps.length) return;
    setDemoPlaying(false);
    setDemoStepIndex(demoSteps.length - 1);
  }

  function handleExitDemo() {
    setDemoPlaying(false);
    setDemoStepIndex(null);
  }

  function handleCaptureBaseline() {
    if (!tree) return;
    setBaselineTree(tree);
    setBaselineTransactions(transactions.map((tx) => ({ ...tx })));
  }

  function handleRestoreBaseline() {
    if (!baselineTransactions.length) return;
    shouldSyncBaselineRef.current = true;
    setTransactions(baselineTransactions.map((tx) => ({ ...tx })));
    setSelectedNodeId(null);
  }

  function handleSelectTransaction(txId, leafNodeId) {
    setSelectedProofTxId(txId);
    if (leafNodeId) {
      setDemoPlaying(false);
      setSelectedNodeId((prev) => (prev === leafNodeId ? null : leafNodeId));
    }
  }

  function handleVerifyTransaction(txId) {
    setSelectedProofTxId(txId);
    setActiveView('proof');
  }

  function handleHighlightProof(proofMeta) {
    setActiveProofHighlight(proofMeta);
    if (proofMeta) {
      setSelectedNodeId(null);
      setDemoPlaying(false);
      setDemoStepIndex(null);
      setActiveView('workspace');
    }
  }

  function handleFocusNodeFromExplorer(nodeId) {
    setDemoPlaying(false);
    setDemoStepIndex(null);
    setSelectedNodeId(nodeId);
    setActiveView('workspace');
  }

  async function handleCopySummaryRoot() {
    if (!tree?.root?.hash) return;
    try {
      await navigator.clipboard.writeText(tree.root.hash);
      setCopiedSummaryRoot(true);
      setTimeout(() => setCopiedSummaryRoot(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="app-shell-bg flex h-screen w-screen overflow-hidden">
      <AppSidebar
        activeView={activeView}
        onSelectView={setActiveView}
        tree={tree}
        isTampered={isTampered}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        t={t}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppTitleBar
          activeView={activeView}
          tree={tree}
          isTampered={isTampered}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onRunDemo={handleStartDemonstration}
          onOpenSettings={() => setActiveView('settings')}
          t={t}
        />

        <main
          ref={mainScrollRef}
          className="bg-grid flex-1 overflow-y-auto px-4 py-5 sm:px-6"
        >
          {cryptoError && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-3 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
              <span>{cryptoError}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {activeView === 'workspace' && (
              <motion.div
                key="view-workspace"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mx-auto max-w-[1440px] space-y-5"
              >
                <div className="grid gap-5 xl:grid-cols-12">
                  <div className="xl:col-span-4">
                    <TransactionInput
                      transactions={transactions}
                      tree={tree}
                      baselineTxMap={baselineTxMap}
                      selectedTxId={selectedTxIdFromNode}
                      onAddTransaction={handleAddTransaction}
                      onEditTransaction={handleEditTransaction}
                      onDeleteTransaction={handleDeleteTransaction}
                      onResetSample={handleResetSample}
                      onClearAll={handleClearAll}
                      onLoadPreset={handleLoadPreset}
                      onSelectTransaction={handleSelectTransaction}
                      onVerifyTransaction={handleVerifyTransaction}
                      onBulkDemonstrate={handleBulkDemonstrate}
                      onStartDemonstration={handleStartDemonstration}
                      t={t}
                    />
                  </div>

                  <div className="space-y-4 xl:col-span-8">
                    <MerkleTreeVisualizer
                      tree={tree}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={(id) => {
                        setDemoPlaying(false);
                        setSelectedNodeId(id);
                      }}
                      diff={diff}
                      activeProof={activeProofHighlight}
                      hashGenerationTick={hashGenerationTick}
                      onLoadSample={handleResetSample}
                      demoFocus={null}
                      onReplayDemo={handleStartDemonstration}
                    />

                    {/* Docked Final Answer Bar right inside the workspace */}
                    {tree && !tree.isEmpty && (
                      <div className="flex flex-col gap-3 rounded-2xl border border-cyan-500/35 bg-gradient-to-r from-[#0a152e]/95 via-[#0d1430]/95 to-[#161030]/95 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                              {t('finalMerkleRoot')}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              ({tree.leafCount} tx · {tree.height} levels)
                            </span>
                          </div>
                          <p className="mt-1 break-all font-mono text-xs text-cyan-200">
                            {tree.root.hash}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCopySummaryRoot}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/15 px-3 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/25"
                          >
                            {copiedSummaryRoot ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-300" />
                                {t('copied')}
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                {t('copy')}
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleStartDemonstration}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-purple-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                          >
                            <Play className="h-3.5 w-3.5" />
                            {t('stepByStepBtn')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeView === 'demo' && (
              <motion.div
                key="view-demo"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mx-auto max-w-[1440px] space-y-5"
              >
                <MerkleTreeVisualizer
                  tree={tree}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={(id) => {
                    setDemoPlaying(false);
                    setSelectedNodeId(id);
                  }}
                  diff={diff}
                  activeProof={null}
                  hashGenerationTick={hashGenerationTick}
                  onLoadSample={handleResetSample}
                  demoFocus={demoFocus}
                  onReplayDemo={handleStartDemonstration}
                />
                <StepByStepDemo
                  tree={tree}
                  steps={demoSteps}
                  activeStepIndex={demoStepIndex}
                  isPlaying={demoPlaying}
                  playbackSpeed={demoSpeed}
                  demoActive={demoStepIndex !== null}
                  onTogglePlay={handleToggleDemoPlay}
                  onSelectStep={handleSelectDemoStep}
                  onSpeedChange={setDemoSpeed}
                  onResetDemo={handleStartDemonstration}
                  onJumpToFinal={handleJumpToFinal}
                  onExitDemo={handleExitDemo}
                />
              </motion.div>
            )}

            {activeView === 'proof' && (
              <motion.div
                key="view-proof"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mx-auto max-w-[1440px]"
              >
                <MerkleProofPanel
                  tree={tree}
                  selectedTxId={selectedProofTxId}
                  onSelectTxId={setSelectedProofTxId}
                  onHighlightProof={handleHighlightProof}
                  isHighlightActive={Boolean(activeProofHighlight)}
                />
              </motion.div>
            )}

            {activeView === 'tamper' && (
              <motion.div
                key="view-tamper"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mx-auto max-w-[1440px]"
              >
                <TamperingDetection
                  transactions={transactions}
                  tree={tree}
                  baselineTree={baselineTree}
                  baselineTransactions={baselineTransactions}
                  diff={diff}
                  onEditTransaction={handleEditTransaction}
                  onCaptureBaseline={handleCaptureBaseline}
                  onRestoreBaseline={handleRestoreBaseline}
                />
              </motion.div>
            )}

            {activeView === 'explorer' && (
              <motion.div
                key="view-explorer"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mx-auto max-w-[1440px]"
              >
                <HashExplorer
                  tree={tree}
                  diff={diff}
                  onFocusNode={handleFocusNodeFromExplorer}
                />
              </motion.div>
            )}

            {activeView === 'learn' && (
              <motion.div
                key="view-learn"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mx-auto max-w-[1440px]"
              >
                <LearningSection onOpenWorkspace={() => setActiveView('workspace')} />
              </motion.div>
            )}

            {activeView === 'settings' && (
              <motion.div
                key="view-settings"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mx-auto max-w-[1160px]"
              >
                <SettingsPanel
                  theme={theme}
                  onSelectTheme={setTheme}
                  language={language}
                  onSelectLanguage={setLanguage}
                  transactionCount={transactions.length}
                  hasBaseline={Boolean(baselineTree && !baselineTree.isEmpty)}
                  onClearTransactions={handleClearAll}
                  onResetAllData={handleResetAllData}
                  t={t}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
