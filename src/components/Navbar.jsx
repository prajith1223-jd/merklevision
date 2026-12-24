import React, { useState } from 'react';
import { GitFork, Menu, X, ShieldCheck, AlertTriangle } from 'lucide-react';
import { shortenHash } from '../utils/hash.js';

const NAV_LINKS = [
  { label: 'Visualizer', href: '#visualizer' },
  { label: 'Step-by-Step', href: '#demonstration' },
  { label: 'Merkle Proof', href: '#proof' },
  { label: 'Tamper Lab', href: '#tamper' },
  { label: 'Hash Explorer', href: '#explorer' },
  { label: 'Learn', href: '#learn' },
];

export default function Navbar({ tree, isTampered }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#04070f]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="#top"
          className="group flex items-center gap-2.5 text-slate-100 focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500/25 via-blue-500/25 to-cyan-500/25 ring-1 ring-cyan-400/35 transition group-hover:ring-cyan-400/70">
            <GitFork className="h-5 w-5 rotate-180 text-cyan-300" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">
              Merkle<span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent">Vision</span>
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-500 sm:block">
              Cryptographic Tree Lab
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/70 hover:text-cyan-200"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Status Pill */}
        <div className="hidden items-center gap-2 lg:flex">
          {tree && !tree.isEmpty ? (
            <a
              href="#explorer"
              className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-mono transition ${
                isTampered
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                  : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
              }`}
              title="Jump to Hash Explorer"
            >
              {isTampered ? (
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span className="text-slate-400">Root:</span>
              <span>{shortenHash(tree.root.hash, 5, 4)}</span>
            </a>
          ) : (
            <span className="rounded-full border border-slate-700/70 bg-slate-900/60 px-3 py-1 text-xs text-slate-400">
              Empty Tree
            </span>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/70 text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200 md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-slate-800/80 bg-[#050914]/95 px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800/80 hover:text-cyan-200"
              >
                {link.label}
              </a>
            ))}
          </nav>
          {tree && !tree.isEmpty && (
            <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 font-mono text-xs text-slate-300">
              <span className="text-slate-500">Root: </span>
              <span className={isTampered ? 'text-rose-300' : 'text-cyan-300'}>
                {shortenHash(tree.root.hash, 10, 8)}
              </span>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
