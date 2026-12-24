import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Cpu, Lock, ShieldCheck } from 'lucide-react';
import { sha256, combineHashes, shortenHash } from '../utils/hash.js';

function MiniMerklePreview() {
  const [hashes, setHashes] = useState({
    h1: '…',
    h2: '…',
    h3: '…',
    h4: '…',
    h12: '…',
    h34: '…',
    root: '…',
  });
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function computePreview() {
      const [h1, h2, h3, h4] = await Promise.all([
        sha256('Alice pays Bob 10 BTC'),
        sha256('Bob pays Charlie 5 BTC'),
        sha256('Charlie pays David 2 BTC'),
        sha256('David pays Eve 1 BTC'),
      ]);
      const [h12, h34] = await Promise.all([
        combineHashes(h1, h2),
        combineHashes(h3, h4),
      ]);
      const root = await combineHashes(h12, h34);
      if (!cancelled) {
        setHashes({ h1, h2, h3, h4, h12, h34, root });
      }
    }
    computePreview();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  const isLeafActive = activeStep === 0;
  const isMidActive = activeStep === 1;
  const isRootActive = activeStep === 2;

  return (
    <div className="glass-panel relative overflow-hidden rounded-2xl p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Live SHA-256 Preview
          </span>
        </div>
        <span className="rounded-md border border-slate-700/80 bg-slate-900/80 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
          {activeStep === 0 ? '1. Hash Leaves' : activeStep === 1 ? '2. Combine Pairs' : '3. Merkle Root'}
        </span>
      </div>

      <svg viewBox="0 0 460 270" className="h-auto w-full select-none" role="img" aria-label="Animated preview of a 4-transaction Merkle Tree">
        <defs>
          <linearGradient id="previewRootGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="50%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
          <linearGradient id="previewEdgeGrad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Edges Level 0 -> Level 1 */}
        {[
          { x1: 60, y1: 215, x2: 120, y2: 135 },
          { x1: 180, y1: 215, x2: 120, y2: 135 },
          { x1: 280, y1: 215, x2: 340, y2: 135 },
          { x1: 400, y1: 215, x2: 340, y2: 135 },
        ].map((line, i) => (
          <g key={`e1-${i}`}>
            <line
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="rgba(100,116,139,0.35)"
              strokeWidth="1.5"
            />
            <motion.line
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="url(#previewEdgeGrad)"
              strokeWidth={isMidActive ? 2.5 : 1.5}
              strokeDasharray="6 6"
              animate={{ strokeDashoffset: [24, 0] }}
              transition={{ repeat: Infinity, duration: 1.4, ease: 'linear' }}
              opacity={isMidActive ? 1 : 0.4}
            />
          </g>
        ))}

        {/* Edges Level 1 -> Root */}
        {[
          { x1: 120, y1: 135, x2: 230, y2: 50 },
          { x1: 340, y1: 135, x2: 230, y2: 50 },
        ].map((line, i) => (
          <g key={`e2-${i}`}>
            <line
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="rgba(100,116,139,0.35)"
              strokeWidth="1.5"
            />
            <motion.line
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="#a855f7"
              strokeWidth={isRootActive ? 2.5 : 1.5}
              strokeDasharray="6 6"
              animate={{ strokeDashoffset: [24, 0] }}
              transition={{ repeat: Infinity, duration: 1.3, ease: 'linear' }}
              opacity={isRootActive ? 1 : 0.4}
            />
          </g>
        ))}

        {/* Root Node */}
        <motion.g
          animate={{ scale: isRootActive ? 1.04 : 1 }}
          transition={{ duration: 0.35 }}
          style={{ transformOrigin: '230px 44px' }}
        >
          <rect
            x="145"
            y="18"
            width="170"
            height="52"
            rx="12"
            fill="#0c152b"
            stroke="url(#previewRootGrad)"
            strokeWidth={isRootActive ? '2.5' : '1.75'}
          />
          <text x="230" y="38" textAnchor="middle" fill="#67e8f9" fontSize="11" fontWeight="700">
            MERKLE ROOT
          </text>
          <text x="230" y="56" textAnchor="middle" fill="#e2e8f0" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            {shortenHash(hashes.root, 6, 5)}
          </text>
        </motion.g>

        {/* Intermediate Nodes */}
        {[
          { x: 120, label: 'H12', sub: 'SHA256(H1+H2)', hash: hashes.h12 },
          { x: 340, label: 'H34', sub: 'SHA256(H3+H4)', hash: hashes.h34 },
        ].map((node) => (
          <motion.g
            key={node.label}
            animate={{ scale: isMidActive ? 1.04 : 1 }}
            transition={{ duration: 0.35 }}
            style={{ transformOrigin: `${node.x}px 132px` }}
          >
            <rect
              x={node.x - 62}
              y="108"
              width="124"
              height="48"
              rx="10"
              fill="#0b1326"
              stroke={isMidActive ? '#38bdf8' : '#3b82f680'}
              strokeWidth={isMidActive ? '2' : '1.25'}
            />
            <text x={node.x} y="127" textAnchor="middle" fill="#c084fc" fontSize="10.5" fontWeight="700">
              {node.label}
            </text>
            <text x={node.x} y="144" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              {shortenHash(node.hash, 5, 4)}
            </text>
          </motion.g>
        ))}

        {/* Leaf Nodes */}
        {[
          { x: 60, label: 'H1', tx: 'Tx 1', hash: hashes.h1 },
          { x: 180, label: 'H2', tx: 'Tx 2', hash: hashes.h2 },
          { x: 280, label: 'H3', tx: 'Tx 3', hash: hashes.h3 },
          { x: 400, label: 'H4', tx: 'Tx 4', hash: hashes.h4 },
        ].map((node) => (
          <motion.g
            key={node.label}
            animate={{ scale: isLeafActive ? 1.04 : 1 }}
            transition={{ duration: 0.35 }}
            style={{ transformOrigin: `${node.x}px 220px` }}
          >
            <rect
              x={node.x - 45}
              y="196"
              width="90"
              height="48"
              rx="9"
              fill="#0a1223"
              stroke={isLeafActive ? '#22d3ee' : '#47556980'}
              strokeWidth={isLeafActive ? '2' : '1.2'}
            />
            <text x={node.x} y="214" textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="700">
              {node.label} · {node.tx}
            </text>
            <text x={node.x} y="232" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
              {shortenHash(node.hash, 4, 3)}
            </text>
          </motion.g>
        ))}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>4 sample transactions compressed into 1 root</span>
        <span className="font-mono text-purple-300">O(log₂ n) proofs</span>
      </div>
    </div>
  );
}

export default function HeroSection() {
  return (
    <section id="top" className="bg-grid relative overflow-hidden border-b border-slate-800/70">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
        {/* Left Copy */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-6"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-200">
            <Cpu className="h-3.5 w-3.5 text-cyan-300" />
            <span>Real-Time SHA-256 · Web Crypto API</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
            Understand Blockchain Through{' '}
            <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent">
              Merkle Trees
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Create transactions, compute authentic SHA-256 hashes, inspect interactive hash
            trees, detect tampering instantly, and verify cryptographic Merkle Proofs directly in
            your browser.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#visualizer"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
            >
              Start Exploring
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#learn"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/75 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
            >
              <BookOpen className="h-4 w-4 text-purple-300" />
              Learn How It Works
            </a>
          </div>

          {/* Concise capability indicators */}
          <div className="mt-9 grid grid-cols-3 gap-3 border-t border-slate-800/80 pt-6 sm:max-w-lg">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-cyan-300">
                <Lock className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">SHA-256</span>
              </div>
              <span className="text-xs text-slate-400">Zero fake hashes</span>
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-purple-300">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">Real Proofs</span>
              </div>
              <span className="text-xs text-slate-400">L/R sibling order</span>
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-blue-300">
                <Cpu className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">Client-Side</span>
              </div>
              <span className="text-xs text-slate-400">Works offline</span>
            </div>
          </div>
        </motion.div>

        {/* Right Animated Preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="lg:col-span-6"
        >
          <MiniMerklePreview />
        </motion.div>
      </div>
    </section>
  );
}
