import React, { useMemo, useState } from 'react';
import { Copy, Check, Search, Crosshair, Database } from 'lucide-react';

const FILTERS = [
  { id: 'all', label: 'All Nodes' },
  { id: 'root', label: 'Merkle Root' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'leaf', label: 'Leaves' },
  { id: 'duplicate', label: 'Odd Duplicates' },
];

export default function HashExplorer({ tree, diff, onFocusNode }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const allNodes = useMemo(() => {
    if (!tree || tree.isEmpty) return [];
    const list = [];
    // Display top-down (Root first -> Leaves last) for clear reading
    for (let lvl = tree.levels.length - 1; lvl >= 0; lvl -= 1) {
      tree.levels[lvl].forEach((node) => list.push(node));
    }
    return list;
  }, [tree]);

  const filteredNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allNodes.filter((node) => {
      if (filter === 'root' && !node.isRoot) return false;
      if (filter === 'intermediate' && (node.isLeaf || node.isRoot)) return false;
      if (filter === 'leaf' && (!node.isLeaf || node.isDuplicate)) return false;
      if (filter === 'duplicate' && !node.isDuplicate) return false;
      if (!q) return true;
      return (
        node.label.toLowerCase().includes(q) ||
        node.hash.toLowerCase().includes(q) ||
        (node.rawData && node.rawData.toLowerCase().includes(q)) ||
        node.formula.toLowerCase().includes(q)
      );
    });
  }, [allNodes, filter, query]);

  async function handleCopy(text, id) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <section id="explorer" className="space-y-4">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
          Full Digest Inspector
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Hash Explorer
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
          Inspect complete 64-character SHA-256 digests for every transaction, leaf hash,
          intermediate node, duplicated odd hash, and the Merkle Root.
        </p>
      </div>

      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        {/* Search & Filters */}
        <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  filter === item.id
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search label, tx, or hash…"
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/75 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>
        </div>

        {/* Node Entries */}
        {!tree || tree.isEmpty ? (
          <div className="py-10 text-center">
            <Database className="mx-auto h-9 w-9 text-slate-600" />
            <p className="mt-2 text-sm text-slate-400">
              No hashes generated yet. Add transactions to explore SHA-256 outputs.
            </p>
          </div>
        ) : filteredNodes.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            No nodes match your current filter or search query.
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {filteredNodes.map((node) => {
              const isChanged = diff?.hasBaseline && diff.changedNodeIds.has(node.id);
              let badgeStyle = 'bg-purple-500/15 text-purple-300 border-purple-500/30';
              let roleText = `Intermediate · L${node.level}`;

              if (node.isRoot) {
                badgeStyle = 'bg-cyan-500/15 text-cyan-200 border-cyan-400/40';
                roleText = 'Merkle Root';
              } else if (node.isDuplicate) {
                badgeStyle = 'bg-amber-500/15 text-amber-300 border-amber-500/35';
                roleText = 'Odd Duplicate';
              } else if (node.isLeaf) {
                badgeStyle = 'bg-blue-500/15 text-blue-300 border-blue-500/30';
                roleText = `Leaf · Tx ${node.txIndex + 1}`;
              }

              return (
                <div
                  key={node.id}
                  className={`rounded-xl border p-3.5 transition ${
                    isChanged
                      ? 'border-rose-500/40 bg-rose-950/15'
                      : 'border-slate-800/80 bg-slate-950/55 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${badgeStyle}`}
                      >
                        {node.label}
                      </span>
                      <span className="text-xs text-slate-400">{roleText}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {node.formula}
                      </span>
                      {isChanged && (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                          CHANGED
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(node.hash, node.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200"
                      >
                        {copiedId === node.id ? (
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
                      <button
                        type="button"
                        onClick={() => onFocusNode(node.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-cyan-300 transition hover:border-cyan-500/40"
                      >
                        <Crosshair className="h-3 w-3" />
                        Inspect
                      </button>
                    </div>
                  </div>

                  {node.rawData && (
                    <p className="mt-2 text-xs text-slate-300">
                      <span className="text-slate-500">Transaction Data: </span>
                      {node.rawData}
                    </p>
                  )}

                  <div className="mt-2 break-all rounded-lg border border-slate-800/90 bg-[#04070f] px-3 py-2 font-mono text-xs text-cyan-200/95">
                    {node.hash}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
