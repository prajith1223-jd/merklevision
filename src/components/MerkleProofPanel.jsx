import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  ShieldX,
  ArrowLeftRight,
  RotateCcw,
  AlertTriangle,
  Eye,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { generateMerkleProof, verifyMerkleProof } from '../utils/merkleProof.js';
import { shortenHash } from '../utils/hash.js';

export default function MerkleProofPanel({
  tree,
  selectedTxId,
  onSelectTxId,
  onHighlightProof,
  isHighlightActive,
}) {
  const [candidateData, setCandidateData] = useState('');
  const [expectedRoot, setExpectedRoot] = useState('');
  const [editableProof, setEditableProof] = useState([]);
  const [proofMeta, setProofMeta] = useState(null);
  const [verification, setVerification] = useState(null);
  const [tamperModeLabel, setTamperModeLabel] = useState(null);

  const realLeaves = tree && !tree.isEmpty
    ? tree.levels[0].filter((node) => !node.isDuplicate)
    : [];

  // Keep selected transaction valid when transactions are deleted
  const effectiveTxId =
    realLeaves.some((l) => l.txId === selectedTxId)
      ? selectedTxId
      : realLeaves[0]?.txId || null;

  // Regenerate proof whenever tree or selected tx changes
  useEffect(() => {
    if (!tree || tree.isEmpty || !effectiveTxId) {
      setProofMeta(null);
      setEditableProof([]);
      setCandidateData('');
      setExpectedRoot('');
      setVerification(null);
      setTamperModeLabel(null);
      return;
    }

    const generated = generateMerkleProof(tree, effectiveTxId);
    if (generated) {
      setProofMeta(generated);
      setEditableProof(generated.proof.map((s) => ({ ...s })));
      setCandidateData(generated.txData);
      setExpectedRoot(generated.rootHash);
      setTamperModeLabel(null);
    }
  }, [tree, effectiveTxId]);

  // Run REAL cryptographic verification whenever inputs change
  useEffect(() => {
    let cancelled = false;
    async function runVerify() {
      if (!proofMeta) {
        setVerification(null);
        return;
      }
      const result = await verifyMerkleProof({
        transactionData: candidateData,
        proof: editableProof,
        expectedRoot,
      });
      if (!cancelled) {
        setVerification(result);
      }
    }
    runVerify();
    return () => {
      cancelled = true;
    };
  }, [candidateData, editableProof, expectedRoot, proofMeta]);

  function handleResetValidProof() {
    if (!proofMeta) return;
    setCandidateData(proofMeta.txData);
    setExpectedRoot(proofMeta.rootHash);
    setEditableProof(proofMeta.proof.map((s) => ({ ...s })));
    setTamperModeLabel(null);
  }

  function handleTamperTx() {
    if (!proofMeta) return;
    setCandidateData(`${proofMeta.txData} [altered]`);
    setTamperModeLabel('Candidate transaction altered');
  }

  function handleCorruptSibling() {
    if (!editableProof.length) {
      setExpectedRoot((prev) => (prev.startsWith('0') ? `f${prev.slice(1)}` : `0${prev.slice(1)}`));
      setTamperModeLabel('Expected root altered');
      return;
    }
    setEditableProof((prev) =>
      prev.map((step, idx) =>
        idx === 0
          ? {
              ...step,
              hash: step.hash.startsWith('a') ? `b${step.hash.slice(1)}` : `a${step.hash.slice(1)}`,
            }
          : step
      )
    );
    setTamperModeLabel('Sibling hash modified');
  }

  function toggleSiblingPosition(stepIdx) {
    setEditableProof((prev) =>
      prev.map((step, idx) =>
        idx === stepIdx
          ? { ...step, position: step.position === 'left' ? 'right' : 'left' }
          : step
      )
    );
    setTamperModeLabel('Sibling L/R position swapped');
  }

  function handleSiblingHashChange(stepIdx, value) {
    setEditableProof((prev) =>
      prev.map((step, idx) => (idx === stepIdx ? { ...step, hash: value } : step))
    );
    setTamperModeLabel('Manual sibling edit');
  }

  if (!tree || tree.isEmpty) {
    return (
      <section id="proof" className="space-y-4">
        <div className="glass-panel rounded-2xl p-8 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-slate-600" />
          <h2 className="mt-3 text-xl font-bold text-white">Merkle Proof Verification</h2>
          <p className="mt-1 text-sm text-slate-400">
            Add at least one transaction to generate and cryptographically verify Merkle Proofs.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="proof" className="space-y-4">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Cryptographic Verification
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Merkle Proof Generator &amp; Verifier
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Select any transaction to extract its minimal authentication path. Every step runs
            real Web Crypto SHA-256 verification with strict left/right sibling order.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onHighlightProof(isHighlightActive ? null : proofMeta)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            isHighlightActive
              ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
              : 'border-slate-700 bg-slate-900/75 text-slate-200 hover:border-emerald-400/50 hover:text-emerald-200'
          }`}
        >
          <Eye className="h-4 w-4" />
          {isHighlightActive ? 'Showing Proof on Tree' : 'Highlight Proof on Tree'}
        </button>
      </div>

      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        {/* Top Controls */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <label
              htmlFor="proof-tx-select"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              1. Select Transaction
            </label>
            <select
              id="proof-tx-select"
              value={effectiveTxId || ''}
              onChange={(e) => onSelectTxId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            >
              {realLeaves.map((leaf, idx) => (
                <option key={leaf.txId} value={leaf.txId}>
                  H{idx + 1}: {leaf.rawData}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-7">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Test Verification Edge Cases
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleResetValidProof}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Valid Proof
              </button>
              <button
                type="button"
                onClick={handleTamperTx}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/25"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                Tamper Transaction
              </button>
              <button
                type="button"
                onClick={handleCorruptSibling}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                {editableProof.length > 0 ? 'Corrupt Sibling Hash' : 'Alter Expected Root'}
              </button>
            </div>
          </div>
        </div>

        {/* Verdict Banner */}
        {verification && (
          <motion.div
            key={`${verification.valid}-${verification.computedRoot}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className={`mt-5 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
              verification.valid
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : 'border-rose-500/45 bg-rose-500/10'
            }`}
          >
            <div className="flex items-start gap-3">
              {verification.valid ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-400" />
              )}
              <div>
                <p
                  className={`text-base font-bold ${
                    verification.valid ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {verification.valid
                    ? 'Transaction verified.'
                    : 'Transaction verification failed.'}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  {verification.error || verification.reason}
                </p>
              </div>
            </div>
            {tamperModeLabel && !verification.valid && (
              <span className="shrink-0 self-start rounded-full border border-rose-500/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-medium text-rose-200 sm:self-center">
                {tamperModeLabel}
              </span>
            )}
          </motion.div>
        )}

        {/* Verification Inputs */}
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
            <label
              htmlFor="candidate-tx-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Candidate Transaction Data
            </label>
            <input
              id="candidate-tx-input"
              type="text"
              value={candidateData}
              onChange={(e) => {
                setCandidateData(e.target.value);
                setTamperModeLabel('Candidate transaction edited');
              }}
              className="w-full rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
            />
            <p className="mt-2 text-[11px] uppercase tracking-wider text-slate-500">
              Computed Leaf Hash ({proofMeta?.leafLabel})
            </p>
            <p className="mt-1 break-all rounded-lg border border-slate-800 bg-[#04070f] px-2.5 py-1.5 font-mono text-xs text-cyan-300">
              {verification?.initialLeafHash || '—'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
            <label
              htmlFor="expected-root-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Expected Merkle Root
            </label>
            <input
              id="expected-root-input"
              type="text"
              value={expectedRoot}
              onChange={(e) => {
                setExpectedRoot(e.target.value);
                setTamperModeLabel('Expected root edited');
              }}
              className="w-full rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200 focus:border-cyan-400/60 focus:outline-none"
            />
            <p className="mt-2 text-[11px] uppercase tracking-wider text-slate-500">
              Computed Root Result
            </p>
            <p
              className={`mt-1 break-all rounded-lg border bg-[#04070f] px-2.5 py-1.5 font-mono text-xs ${
                verification?.valid
                  ? 'border-emerald-500/40 text-emerald-300'
                  : 'border-rose-500/40 text-rose-300'
              }`}
            >
              {verification?.computedRoot || 'Invalid input'}
            </p>
          </div>
        </div>

        {/* Step-by-step Proof Path */}
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Proof Path ({editableProof.length}{' '}
              {editableProof.length === 1 ? 'sibling hash' : 'sibling hashes'} required)
            </h3>
            <span className="text-xs text-slate-400">
              Try swapping Left/Right position or editing a sibling hash to see verification fail
            </span>
          </div>

          {editableProof.length === 0 ? (
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-4 text-xs text-slate-300">
              This tree contains only 1 transaction, so the leaf hash itself is the Merkle Root.
              No sibling hashes are needed (0 proof steps).
            </div>
          ) : (
            <div className="space-y-3">
              {editableProof.map((step, idx) => {
                const vStep = verification?.steps?.[idx];
                return (
                  <div
                    key={`proof-step-${step.level}-${idx}`}
                    className="rounded-xl border border-slate-800/90 bg-slate-900/55 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-purple-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-purple-300">
                          Step {idx + 1} · Level {step.level}
                        </span>
                        <span className="text-xs text-slate-300">
                          Sibling: <strong className="font-mono text-emerald-300">{step.siblingLabel}</strong>
                        </span>
                        {step.isDuplicate && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                            Odd duplicate
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSiblingPosition(idx)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-mono text-cyan-200 transition hover:border-cyan-400/60"
                        title="Click to toggle Left/Right concatenation order"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        Sibling Position: <strong className="uppercase">{step.position}</strong>
                      </button>
                    </div>

                    <div className="mt-3 grid gap-3 lg:grid-cols-2">
                      <div>
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Sibling Hash (editable)
                        </p>
                        <input
                          type="text"
                          value={step.hash}
                          onChange={(e) => handleSiblingHashChange(idx, e.target.value)}
                          className="w-full rounded-lg border border-slate-800 bg-[#04070f] px-2.5 py-1.5 font-mono text-[11px] text-emerald-300 focus:border-cyan-400/60 focus:outline-none"
                        />
                      </div>

                      <div>
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Intermediate Calculated Hash{' '}
                          <span className="normal-case text-slate-400">
                            ({step.position === 'left' ? 'SHA256(Sibling + Current)' : 'SHA256(Current + Sibling)'})
                          </span>
                        </p>
                        <div className="break-all rounded-lg border border-slate-800 bg-[#04070f] px-2.5 py-1.5 font-mono text-[11px] text-blue-300">
                          {vStep ? (
                            <span title={vStep.computedHash}>
                              {vStep.computedHash}
                            </span>
                          ) : (
                            'Waiting for valid hex…'
                          )}
                        </div>
                      </div>
                    </div>

                    {vStep && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-500">
                        <span>
                          Left: <span className="text-slate-300">{shortenHash(vStep.leftHash, 6, 4)}</span>
                        </span>
                        <span>+</span>
                        <span>
                          Right: <span className="text-slate-300">{shortenHash(vStep.rightHash, 6, 4)}</span>
                        </span>
                        <span>→</span>
                        <span className="text-cyan-300">{shortenHash(vStep.computedHash, 6, 4)}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
