import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy,
  Check,
  Play,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  GitFork,
  ArrowUp,
  ArrowDown,
  Layers,
  Info,
  X,
} from 'lucide-react';
import HashNode, { NODE_HEIGHT, NODE_WIDTH } from './HashNode.jsx';
import { getNodeRelationships } from '../utils/merkleTree.js';

const H_GAP = 20;
const V_GAP = 54;
const PAD_X = 24;
const PAD_Y = 36;

function computeTreeLayout(tree) {
  if (!tree || tree.isEmpty) {
    return { positions: {}, edges: [], width: 520, height: 260 };
  }

  const positions = {};
  const levelCount = tree.levels.length;
  const leafLevel = tree.levels[0];

  const leafSpan = leafLevel.length * NODE_WIDTH + Math.max(0, leafLevel.length - 1) * H_GAP;
  const width = Math.max(520, leafSpan + PAD_X * 2);
  const startX = (width - leafSpan) / 2;

  // Assign centered X coordinates to leaf level (index 0)
  leafLevel.forEach((node, idx) => {
    const x = startX + NODE_WIDTH / 2 + idx * (NODE_WIDTH + H_GAP);
    const y = PAD_Y + (levelCount - 1) * (NODE_HEIGHT + V_GAP) + NODE_HEIGHT / 2;
    positions[node.id] = { x, y };
  });

  // Position every parent directly halfway between its two children
  for (let lvl = 1; lvl < levelCount; lvl += 1) {
    const levelNodes = tree.levels[lvl];
    const y = PAD_Y + (levelCount - 1 - lvl) * (NODE_HEIGHT + V_GAP) + NODE_HEIGHT / 2;
    levelNodes.forEach((node) => {
      const leftPos = positions[node.leftChildId];
      const rightPos = positions[node.rightChildId];
      const x =
        leftPos && rightPos
          ? (leftPos.x + rightPos.x) / 2
          : PAD_X + NODE_WIDTH / 2;
      positions[node.id] = { x, y };
    });
  }

  const edges = [];
  for (let lvl = 1; lvl < levelCount; lvl += 1) {
    tree.levels[lvl].forEach((parent) => {
      const pPos = positions[parent.id];
      if (parent.leftChildId && positions[parent.leftChildId]) {
        const cPos = positions[parent.leftChildId];
        edges.push({
          key: `${parent.id}->${parent.leftChildId}`,
          parentId: parent.id,
          childId: parent.leftChildId,
          side: 'L',
          x1: cPos.x,
          y1: cPos.y - NODE_HEIGHT / 2,
          x2: pPos.x,
          y2: pPos.y + NODE_HEIGHT / 2,
          childIsDuplicate: Boolean(tree.nodeMap[parent.leftChildId]?.isDuplicate),
        });
      }
      if (parent.rightChildId && positions[parent.rightChildId]) {
        const cPos = positions[parent.rightChildId];
        edges.push({
          key: `${parent.id}->${parent.rightChildId}`,
          parentId: parent.id,
          childId: parent.rightChildId,
          side: 'R',
          x1: cPos.x,
          y1: cPos.y - NODE_HEIGHT / 2,
          x2: pPos.x,
          y2: pPos.y + NODE_HEIGHT / 2,
          childIsDuplicate: Boolean(tree.nodeMap[parent.rightChildId]?.isDuplicate),
        });
      }
    });
  }

  const height = levelCount * NODE_HEIGHT + Math.max(0, levelCount - 1) * V_GAP + PAD_Y * 2;

  return { positions, edges, width, height };
}

export default function MerkleTreeVisualizer({
  tree,
  selectedNodeId,
  onSelectNode,
  diff,
  activeProof,
  hashGenerationTick,
  onLoadSample,
  demoFocus,
  onReplayDemo,
}) {
  const [zoom, setZoom] = useState(1);
  const [copiedId, setCopiedId] = useState(null);
  const [animatingLevel, setAnimatingLevel] = useState(null);
  const replayIntervalRef = useRef(null);
  const replayTimeoutRef = useRef(null);

  const clearReplayTimers = () => {
    if (replayIntervalRef.current) {
      clearInterval(replayIntervalRef.current);
      replayIntervalRef.current = null;
    }
    if (replayTimeoutRef.current) {
      clearTimeout(replayTimeoutRef.current);
      replayTimeoutRef.current = null;
    }
  };

  useEffect(() => () => clearReplayTimers(), []);

  const layout = useMemo(() => computeTreeLayout(tree), [tree]);

  const relationships = useMemo(
    () => (tree && !tree.isEmpty ? getNodeRelationships(tree.nodeMap, selectedNodeId) : null),
    [tree, selectedNodeId]
  );

  const proofSiblingIds = useMemo(() => {
    const set = new Set();
    activeProof?.proof?.forEach((step) => {
      if (step.siblingId) set.add(step.siblingId);
    });
    return set;
  }, [activeProof]);

  const proofCurrentIds = useMemo(() => {
    const set = new Set();
    if (activeProof?.leafId) set.add(activeProof.leafId);
    activeProof?.proof?.forEach((step) => {
      if (step.parentId) set.add(step.parentId);
    });
    return set;
  }, [activeProof]);

  // Brief bottom-up pulse when transactions mutate or user clicks Replay
  useEffect(() => {
    if (!tree || tree.isEmpty || hashGenerationTick === 0) return;
    clearReplayTimers();
    let current = 0;
    setAnimatingLevel(0);
    replayIntervalRef.current = setInterval(() => {
      current += 1;
      if (current >= tree.levels.length) {
        clearInterval(replayIntervalRef.current);
        replayIntervalRef.current = null;
        replayTimeoutRef.current = setTimeout(() => setAnimatingLevel(null), 500);
      } else {
        setAnimatingLevel(current);
      }
    }, 360);
    return () => clearReplayTimers();
  }, [hashGenerationTick, tree]);

  const demoVisibleNodeIds = useMemo(() => {
    if (!demoFocus?.revealedIds) return null;
    return demoFocus.revealedIds;
  }, [demoFocus]);

  const demoInputNodeIds = useMemo(() => {
    const set = new Set();
    if (demoFocus?.leftChildId) set.add(demoFocus.leftChildId);
    if (demoFocus?.rightChildId) set.add(demoFocus.rightChildId);
    if (demoFocus?.duplicateSourceId) set.add(demoFocus.duplicateSourceId);
    return set;
  }, [demoFocus]);

  function handleReplayAnimation() {
    if (onReplayDemo) {
      onReplayDemo();
      return;
    }
    if (!tree || tree.isEmpty) return;
    clearReplayTimers();
    let current = 0;
    setAnimatingLevel(0);
    replayIntervalRef.current = setInterval(() => {
      current += 1;
      if (current >= tree.levels.length) {
        clearInterval(replayIntervalRef.current);
        replayIntervalRef.current = null;
        replayTimeoutRef.current = setTimeout(() => setAnimatingLevel(null), 550);
      } else {
        setAnimatingLevel(current);
      }
    }, 520);
  }

  async function copyText(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Fallback ignored gracefully
    }
  }

  const selectedNode =
    selectedNodeId && tree && !tree.isEmpty ? tree.nodeMap[selectedNodeId] : null;
  const parentNode =
    selectedNode?.parentId ? tree.nodeMap[selectedNode.parentId] : null;
  const leftChild =
    selectedNode?.leftChildId ? tree.nodeMap[selectedNode.leftChildId] : null;
  const rightChild =
    selectedNode?.rightChildId ? tree.nodeMap[selectedNode.rightChildId] : null;
  const siblingNode =
    relationships?.siblingId ? tree.nodeMap[relationships.siblingId] : null;

  return (
    <div className="glass-panel flex flex-col rounded-2xl p-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300">
            <GitFork className="h-4 w-4 rotate-180" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-white">Interactive Merkle Tree</h3>
            <p className="text-xs text-slate-400">
              {tree && !tree.isEmpty
                ? `${tree.leafCount} leaf tx · ${tree.height} ${tree.height === 1 ? 'level' : 'levels'}${
                    tree.duplicatedCount > 0 ? ` · ${tree.duplicatedCount} odd duplicate(s)` : ''
                  }`
                : 'Add transactions to generate the tree'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleReplayAnimation}
            disabled={!tree || tree.isEmpty}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-500/15 px-2.5 py-1.5 text-xs font-medium text-purple-200 transition hover:bg-purple-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5" />
            Animate Build
          </button>

          <div className="flex items-center rounded-lg border border-slate-700/80 bg-slate-900/70">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.55, Math.round((z - 0.15) * 100) / 100))}
              className="p-1.5 text-slate-300 transition hover:text-cyan-300"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[44px] text-center font-mono text-[11px] text-slate-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.15) * 100) / 100))}
              className="p-1.5 text-slate-300 transition hover:text-cyan-300"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="border-l border-slate-800 p-1.5 text-slate-400 transition hover:text-cyan-300"
              aria-label="Reset zoom"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-cyan-400/70 bg-cyan-500/20" />
          Leaf Hash
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-purple-400/70 bg-purple-500/20" />
          Parent Hash
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-amber-400/80 border-dashed bg-amber-500/20" />
          Odd Duplicate
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-emerald-400 bg-emerald-500/25" />
          Proof Sibling
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-rose-400 bg-rose-500/25" />
          Tampered / Changed
        </span>
        {demoFocus?.stepLabel ? (
          <span className="ml-auto rounded-full border border-purple-500/45 bg-purple-500/15 px-2.5 py-0.5 font-mono text-[10px] text-purple-200">
            {demoFocus.stepLabel}
          </span>
        ) : (
          animatingLevel !== null && (
            <span className="ml-auto rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[10px] text-cyan-200">
              Computing Level {animatingLevel}…
            </span>
          )
        )}
      </div>

      {/* SVG Canvas */}
      <div className="svg-canvas-surface mt-3 overflow-x-auto rounded-xl border p-2">
        {!tree || tree.isEmpty ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
            <Layers className="h-10 w-10 text-slate-600" />
            <p className="mt-3 text-base font-semibold text-slate-200">
              No Merkle Tree to display
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              Add at least one transaction to compute SHA-256 leaf hashes and generate the tree.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-4 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
            >
              Load 4 Sample Transactions
            </button>
          </div>
        ) : (
          <div className="flex justify-center">
            <svg
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              style={{
                width: `${layout.width * zoom}px`,
                minWidth: `${Math.min(layout.width * zoom, 520)}px`,
                height: 'auto',
              }}
              className="select-none transition-all duration-200"
              role="img"
              aria-label="Interactive Merkle Tree SVG diagram"
            >
              <defs>
                <linearGradient id="mvRootStroke" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="50%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
                <filter id="mvNodeGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Edges */}
              <g>
                {layout.edges.map((edge) => {
                  const isEdgeRelated = relationships?.relatedEdgeKeys?.has(edge.key);
                  const isEdgeChanged =
                    diff?.hasBaseline &&
                    diff.changedNodeIds.has(edge.parentId) &&
                    diff.changedNodeIds.has(edge.childId);
                  const isEdgeAnimating =
                    animatingLevel !== null &&
                    tree.nodeMap[edge.parentId]?.level === animatingLevel;
                  const isEdgeProof =
                    proofSiblingIds.has(edge.childId) ||
                    (proofCurrentIds.has(edge.childId) && proofCurrentIds.has(edge.parentId));

                  const isEdgeDemoActive = Boolean(
                    demoFocus &&
                      demoFocus.activeNodeId === edge.parentId &&
                      (demoFocus.leftChildId === edge.childId ||
                        demoFocus.rightChildId === edge.childId)
                  );
                  const isEdgeUnrevealed = Boolean(
                    demoVisibleNodeIds &&
                      (!demoVisibleNodeIds.has(edge.parentId) ||
                        !demoVisibleNodeIds.has(edge.childId))
                  );

                  const midY = (edge.y1 + edge.y2) / 2;
                  const pathD = `M ${edge.x1} ${edge.y1} C ${edge.x1} ${midY}, ${edge.x2} ${midY}, ${edge.x2} ${edge.y2}`;

                  let stroke = 'rgba(100, 116, 139, 0.38)';
                  let strokeWidth = 1.5;
                  if (edge.childIsDuplicate) stroke = 'rgba(245, 158, 11, 0.45)';
                  if (isEdgeProof) {
                    stroke = '#10b981';
                    strokeWidth = 2.2;
                  }
                  if (isEdgeRelated) {
                    stroke = '#22d3ee';
                    strokeWidth = 2.4;
                  }
                  if (isEdgeDemoActive) {
                    stroke = '#22d3ee';
                    strokeWidth = 2.8;
                  }
                  if (isEdgeChanged) {
                    stroke = '#f43f5e';
                    strokeWidth = 2.4;
                  }
                  if (isEdgeAnimating) {
                    stroke = '#38bdf8';
                    strokeWidth = 2.6;
                  }

                  const dimmed =
                    isEdgeUnrevealed ||
                    (selectedNodeId && !isEdgeRelated && !isEdgeChanged && !isEdgeAnimating) ||
                    (demoFocus && !isEdgeDemoActive && isEdgeUnrevealed);

                  return (
                    <g key={edge.key} style={{ opacity: isEdgeUnrevealed ? 0.12 : dimmed ? 0.2 : 1 }}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        strokeDasharray={edge.childIsDuplicate ? '5 4' : undefined}
                      />
                      {(isEdgeRelated || isEdgeAnimating || isEdgeProof || isEdgeChanged || isEdgeDemoActive) && (
                        <motion.path
                          d={pathD}
                          fill="none"
                          stroke={
                            isEdgeChanged
                              ? '#fb7185'
                              : isEdgeProof
                                ? '#34d399'
                                : '#67e8f9'
                          }
                          strokeWidth="2"
                          strokeDasharray="6 8"
                          animate={{ strokeDashoffset: [28, 0] }}
                          transition={{ repeat: Infinity, duration: 1.25, ease: 'linear' }}
                        />
                      )}
                      {/* L/R Order Badge on midpoint when highlighted */}
                      {(isEdgeRelated || isEdgeProof || isEdgeDemoActive) && (
                        <g
                          transform={`translate(${(edge.x1 + edge.x2) / 2}, ${midY})`}
                        >
                          <circle r="8.5" fill="#0b1224" stroke={stroke} strokeWidth="1.2" />
                          <text
                            y="3"
                            textAnchor="middle"
                            fill="#e2e8f0"
                            fontSize="8.5"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {edge.side}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Nodes */}
              <g>
                {tree.levels.map((levelNodes) =>
                  levelNodes.map((node) => {
                    const pos = layout.positions[node.id];
                    if (!pos) return null;

                    const isSelected = selectedNodeId === node.id;
                    const isRelated = Boolean(relationships?.relatedNodeIds?.has(node.id));
                    const isChanged = Boolean(diff?.hasBaseline && diff.changedNodeIds.has(node.id));
                    const isProofSibling = proofSiblingIds.has(node.id);
                    const isProofCurrent = proofCurrentIds.has(node.id);
                    const isDemoTarget = demoFocus?.activeNodeId === node.id;
                    const isDemoInput = demoInputNodeIds.has(node.id);
                    const isDemoUnrevealed = Boolean(
                      demoVisibleNodeIds && !demoVisibleNodeIds.has(node.id)
                    );
                    const isDimmed =
                      isDemoUnrevealed ||
                      (Boolean(selectedNodeId) &&
                        !isRelated &&
                        !isChanged &&
                        !isProofSibling &&
                        !isDemoTarget &&
                        !isDemoInput &&
                        animatingLevel === null);
                    const isPulseLevel =
                      isDemoTarget || (animatingLevel !== null && node.level === animatingLevel);

                    return (
                      <motion.g
                        key={node.id}
                        initial={{ opacity: 0, y: -8 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          scale: isPulseLevel ? 1.05 : 1,
                        }}
                        transition={{ duration: 0.25 }}
                        style={{ transformOrigin: `${pos.x}px ${pos.y}px` }}
                      >
                        <HashNode
                          node={node}
                          x={pos.x}
                          y={pos.y}
                          isSelected={isSelected || isDemoTarget}
                          isRelated={isRelated || isDemoInput}
                          isDimmed={isDimmed}
                          isChanged={isChanged}
                          isProofSibling={isProofSibling}
                          isProofCurrent={isProofCurrent}
                          onSelect={(clicked) =>
                            onSelectNode(selectedNodeId === clicked.id ? null : clicked.id)
                          }
                        />
                      </motion.g>
                    );
                  })
                )}
              </g>
            </svg>
          </div>
        )}
      </div>

      {/* Selected Node Inspector */}
      <AnimatePresence mode="wait">
        {selectedNode ? (
          <motion.div
            key={selectedNode.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2 }}
            className="mt-4 rounded-xl border border-cyan-500/30 bg-slate-950/75 p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                  {selectedNode.isRoot ? 'MERKLE ROOT' : selectedNode.label}
                </span>
                <span className="text-xs text-slate-400">
                  Level {selectedNode.level} ·{' '}
                  {selectedNode.isDuplicate
                    ? 'Duplicated Odd Node'
                    : selectedNode.isLeaf
                      ? `Leaf (Tx ${selectedNode.txIndex + 1})`
                      : 'Intermediate Parent Node'}
                </span>
                {diff?.hasBaseline && diff.changedNodeIds.has(selectedNode.id) && (
                  <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                    CHANGED FROM BASELINE
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSelectNode(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                aria-label="Close node details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Full SHA-256 Hash */}
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Full SHA-256 Hash (64 hex chars / 256 bits)
                </span>
                <button
                  type="button"
                  onClick={() => copyText(selectedNode.hash, `hash-${selectedNode.id}`)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
                >
                  {copiedId === `hash-${selectedNode.id}` ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy Hash
                    </>
                  )}
                </button>
              </div>
              <div className="break-all rounded-lg border border-slate-800 bg-[#04070f] px-3 py-2 font-mono text-xs text-cyan-200">
                {selectedNode.hash}
              </div>
            </div>

            {/* Formula / Pre-image */}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Derivation Formula
                </p>
                <p className="mt-1 font-mono text-xs text-purple-300">
                  {selectedNode.formula}
                </p>
                <p className="mt-1.5 break-all text-xs text-slate-300">
                  {selectedNode.isLeaf
                    ? `Input: "${selectedNode.rawData}"`
                    : `Concatenated: ${selectedNode.combinedInput.slice(0, 20)}… + ${selectedNode.combinedInput.slice(64, 84)}…`}
                </p>
              </div>

              {/* Navigation Chips (Parent / Sibling / Children) */}
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Node Relationships
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {parentNode && (
                    <button
                      type="button"
                      onClick={() => onSelectNode(parentNode.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-blue-500/40 bg-blue-500/15 px-2 py-1 text-[11px] font-mono text-blue-200 hover:bg-blue-500/25"
                    >
                      <ArrowUp className="h-3 w-3" />
                      Parent: {parentNode.label}
                    </button>
                  )}
                  {siblingNode && (
                    <button
                      type="button"
                      onClick={() => onSelectNode(siblingNode.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-mono text-emerald-200 hover:bg-emerald-500/25"
                    >
                      Sibling: {siblingNode.label}
                    </button>
                  )}
                  {leftChild && (
                    <button
                      type="button"
                      onClick={() => onSelectNode(leftChild.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-purple-500/40 bg-purple-500/15 px-2 py-1 text-[11px] font-mono text-purple-200 hover:bg-purple-500/25"
                    >
                      <ArrowDown className="h-3 w-3" />
                      L: {leftChild.label}
                    </button>
                  )}
                  {rightChild && (
                    <button
                      type="button"
                      onClick={() => onSelectNode(rightChild.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-purple-500/40 bg-purple-500/15 px-2 py-1 text-[11px] font-mono text-purple-200 hover:bg-purple-500/25"
                    >
                      <ArrowDown className="h-3 w-3" />
                      R: {rightChild.label}
                    </button>
                  )}
                  {!parentNode && !siblingNode && !leftChild && !rightChild && (
                    <span className="text-xs text-slate-400">
                      Single-transaction root (leaf is its own root).
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-800/70 bg-slate-950/40 px-3.5 py-2.5 text-xs text-slate-400">
            <Info className="h-4 w-4 shrink-0 text-cyan-400" />
            <span>
              Click any node in the tree to inspect its full 64-character SHA-256 hash, derivation
              formula, and parent/child relationships.
            </span>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
