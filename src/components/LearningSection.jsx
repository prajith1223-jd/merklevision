import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, BookOpen, Blocks, ShieldCheck } from 'lucide-react';
import { LEARNING_TOPICS, BITCOIN_SCALE_EXAMPLES } from '../data/learningContent.js';

const ACCENT_STYLES = {
  cyan: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300',
  purple: 'border-purple-500/35 bg-purple-500/10 text-purple-300',
  blue: 'border-blue-500/35 bg-blue-500/10 text-blue-300',
  emerald: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
};

function BlockHeaderDiagram() {
  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <Blocks className="h-4 w-4 text-purple-400" />
        <h3 className="text-sm font-semibold text-white">Bitcoin Block Header Anatomy (80 bytes)</h3>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <span className="text-[10px] font-semibold uppercase text-slate-500">32 bytes</span>
          <p className="mt-0.5 text-xs font-semibold text-slate-200">Previous Block Hash</p>
          <p className="mt-1 font-mono text-[10px] text-slate-400">Links block chain</p>
        </div>
        <div className="rounded-xl border border-cyan-500/45 bg-cyan-500/10 p-3">
          <span className="text-[10px] font-semibold uppercase text-cyan-300">32 bytes</span>
          <p className="mt-0.5 text-xs font-semibold text-cyan-100">Merkle Root</p>
          <p className="mt-1 font-mono text-[10px] text-cyan-300">Commits to ALL txs</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <span className="text-[10px] font-semibold uppercase text-slate-500">8 bytes</span>
          <p className="mt-0.5 text-xs font-semibold text-slate-200">Timestamp &amp; Target</p>
          <p className="mt-1 font-mono text-[10px] text-slate-400">Time &amp; difficulty</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <span className="text-[10px] font-semibold uppercase text-slate-500">8 bytes</span>
          <p className="mt-0.5 text-xs font-semibold text-slate-200">Version &amp; Nonce</p>
          <p className="mt-1 font-mono text-[10px] text-slate-400">Proof-of-Work input</p>
        </div>
      </div>

      {/* Simple Proof Path SVG */}
      <div className="mt-4 rounded-xl border border-slate-800/80 bg-[#050914] p-3">
        <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
          <span>Example: Proving Tx 2 needs only 2 sibling hashes (H1 &amp; H34)</span>
          <span className="font-mono text-emerald-300">Green = Proof Siblings</span>
        </div>
        <svg viewBox="0 0 460 140" className="h-auto w-full" role="img" aria-label="Merkle proof path diagram">
          {/* Connecting Lines */}
          <line x1="65" y1="112" x2="135" y2="70" stroke="#10b981" strokeWidth="2" />
          <line x1="205" y1="112" x2="135" y2="70" stroke="#22d3ee" strokeWidth="2" />
          <line x1="305" y1="112" x2="355" y2="70" stroke="#334155" strokeWidth="1.5" />
          <line x1="405" y1="112" x2="355" y2="70" stroke="#334155" strokeWidth="1.5" />
          <line x1="135" y1="70" x2="230" y2="26" stroke="#22d3ee" strokeWidth="2" />
          <line x1="355" y1="70" x2="230" y2="26" stroke="#10b981" strokeWidth="2" />

          {/* Root */}
          <rect x="175" y="8" width="110" height="30" rx="8" fill="#0f1730" stroke="#22d3ee" strokeWidth="1.8" />
          <text x="230" y="27" textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="700">Merkle Root</text>

          {/* Mid */}
          <rect x="92" y="54" width="86" height="28" rx="7" fill="#0d172e" stroke="#22d3ee" strokeWidth="1.5" />
          <text x="135" y="72" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="600">H12 (calc)</text>
          <rect x="312" y="54" width="86" height="28" rx="7" fill="#071f1b" stroke="#10b981" strokeWidth="1.8" />
          <text x="355" y="72" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">H34 (proof)</text>

          {/* Leaves */}
          <rect x="28" y="102" width="74" height="26" rx="6" fill="#071f1b" stroke="#10b981" strokeWidth="1.8" />
          <text x="65" y="119" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="700">H1 (proof)</text>
          <rect x="168" y="102" width="74" height="26" rx="6" fill="#091a2e" stroke="#22d3ee" strokeWidth="1.8" />
          <text x="205" y="119" textAnchor="middle" fill="#67e8f9" fontSize="9.5" fontWeight="700">H2 (target)</text>
          <rect x="272" y="102" width="66" height="26" rx="6" fill="#0b1224" stroke="#475569" strokeWidth="1.2" />
          <text x="305" y="119" textAnchor="middle" fill="#64748b" fontSize="9.5">H3</text>
          <rect x="372" y="102" width="66" height="26" rx="6" fill="#0b1224" stroke="#475569" strokeWidth="1.2" />
          <text x="405" y="119" textAnchor="middle" fill="#64748b" fontSize="9.5">H4</text>
        </svg>
      </div>
    </div>
  );
}

export default function LearningSection({ onOpenWorkspace }) {
  const [openId, setOpenId] = useState(LEARNING_TOPICS[0].id);

  return (
    <section id="learn" className="space-y-6">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-purple-400">
          Guided Curriculum
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Learn How Merkle Trees Work
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
          From single leaf hashes to Bitcoin Simple Payment Verification (SPV), explore the core
          concepts behind tamper-evident blockchain data structures.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Accordion Concepts */}
        <div className="space-y-3 lg:col-span-7">
          {LEARNING_TOPICS.map((topic) => {
            const isOpen = openId === topic.id;
            return (
              <div
                key={topic.id}
                className="glass-card overflow-hidden rounded-2xl transition hover:border-slate-700"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : topic.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div>
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${ACCENT_STYLES[topic.accent]}`}
                    >
                      {topic.category}
                    </span>
                    <h3 className="mt-1.5 text-base font-semibold text-white">{topic.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-400">{topic.summary}</p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-cyan-300' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden border-t border-slate-800/70"
                    >
                      <div className="space-y-3 px-5 py-4 text-sm text-slate-300">
                        <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
                          {topic.details.map((line, i) => (
                            <li key={i} className="flex gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="rounded-lg border border-slate-800 bg-[#04070f] px-3 py-2 font-mono text-xs text-purple-300">
                          {topic.formula}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Visual Diagrams & Scale Comparison */}
        <div className="space-y-5 lg:col-span-5">
          <BlockHeaderDiagram />

          <div className="glass-card rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">SPV Proof Scaling Efficiency</h3>
            </div>
            <p className="mb-3 text-xs text-slate-400">
              Even as block sizes grow exponentially, Merkle Proofs remain tiny (32 bytes × tree height).
            </p>
            <div className="overflow-hidden rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Block Size</th>
                    <th className="px-3 py-2">Proof Hashes</th>
                    <th className="px-3 py-2">Proof Size</th>
                    <th className="px-3 py-2 text-right">Savings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono text-slate-200">
                  {BITCOIN_SCALE_EXAMPLES.map((row) => (
                    <tr key={row.transactions} className="bg-slate-950/50">
                      <td className="px-3 py-2 font-sans text-slate-300">{row.transactions}</td>
                      <td className="px-3 py-2 text-cyan-300">{row.proofHashes}</td>
                      <td className="px-3 py-2 text-purple-300">{row.bytes}</td>
                      <td className="px-3 py-2 text-right text-emerald-300">{row.savings}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-card rounded-2xl border border-cyan-500/25 p-5">
            <div className="flex items-start gap-3">
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
              <div>
                <h4 className="text-sm font-semibold text-white">Hands-On Tip</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Switch to the{' '}
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace?.()}
                    className="text-cyan-300 underline decoration-cyan-500/40 underline-offset-2 hover:text-cyan-200"
                  >
                    Tree &amp; Transactions
                  </button>{' '}
                  module and try the <span className="font-mono text-amber-300">3 tx</span> or{' '}
                  <span className="font-mono text-amber-300">5 tx</span> preset to see how
                  odd-numbered levels duplicate the final hash automatically.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
