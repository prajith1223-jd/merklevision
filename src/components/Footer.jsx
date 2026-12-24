import React from 'react';
import { GitFork, Lock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#03050c]/90">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500/20 to-cyan-500/20 ring-1 ring-cyan-500/30">
            <GitFork className="h-4 w-4 rotate-180 text-cyan-300" />
          </span>
          <div>
            <p className="font-semibold text-slate-200">MerkleVision</p>
            <p className="text-xs text-slate-500">Interactive Blockchain &amp; Cryptography Visualizer</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
          <a href="#visualizer" className="transition hover:text-cyan-300">Visualizer</a>
          <a href="#proof" className="transition hover:text-cyan-300">Merkle Proof</a>
          <a href="#tamper" className="transition hover:text-cyan-300">Tamper Lab</a>
          <a href="#explorer" className="transition hover:text-cyan-300">Hash Explorer</a>
          <a href="#learn" className="transition hover:text-cyan-300">Learn</a>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          <span>100% local SHA-256 via Web Crypto API</span>
        </div>
      </div>
    </footer>
  );
}
