import React from 'react';
import { shortenHash } from '../utils/hash.js';

export const NODE_WIDTH = 156;
export const NODE_HEIGHT = 68;

/**
 * Interactive SVG node inside MerkleTreeVisualizer.
 * Displays role badge, readable label, and shortened SHA-256 digest.
 */
export default function HashNode({
  node,
  x,
  y,
  isSelected,
  isRelated,
  isDimmed,
  isChanged,
  isProofSibling,
  isProofCurrent,
  showFullHashInLabel = false,
  onSelect,
}) {
  const halfW = NODE_WIDTH / 2;
  const halfH = NODE_HEIGHT / 2;

  let strokeColor = 'rgba(100, 116, 139, 0.5)';
  let strokeWidth = 1.4;
  let fillColor = '#0a1224';
  let strokeDasharray = undefined;
  let badgeText = null;
  let badgeFill = '#0ea5e9';
  let badgeBg = 'rgba(14, 165, 233, 0.15)';
  let labelColor = '#e2e8f0';

  if (node.isRoot) {
    strokeColor = 'url(#mvRootStroke)';
    strokeWidth = 2.2;
    fillColor = '#0f1730';
    badgeText = 'ROOT';
    badgeFill = '#67e8f9';
    badgeBg = 'rgba(6, 182, 212, 0.18)';
    labelColor = '#f8fafc';
  } else if (node.isDuplicate) {
    strokeColor = 'rgba(245, 158, 11, 0.7)';
    strokeDasharray = '5 3';
    fillColor = '#171521';
    badgeText = 'DUP';
    badgeFill = '#fcd34d';
    badgeBg = 'rgba(245, 158, 11, 0.18)';
    labelColor = '#fde68a';
  } else if (node.isLeaf) {
    strokeColor = 'rgba(56, 189, 248, 0.45)';
    fillColor = '#091326';
    badgeText = `TX ${(node.txIndex ?? 0) + 1}`;
    badgeFill = '#7dd3fc';
    badgeBg = 'rgba(56, 189, 248, 0.14)';
    labelColor = '#bae6fd';
  } else {
    strokeColor = 'rgba(168, 85, 247, 0.45)';
    fillColor = '#0d132b';
    badgeText = `LVL ${node.level}`;
    badgeFill = '#d8b4fe';
    badgeBg = 'rgba(168, 85, 247, 0.15)';
    labelColor = '#e9d5ff';
  }

  if (isProofSibling) {
    strokeColor = '#10b981';
    strokeWidth = 2.2;
    fillColor = '#071d1b';
    badgeText = 'SIBLING';
    badgeFill = '#6ee7b7';
    badgeBg = 'rgba(16, 185, 129, 0.2)';
  } else if (isProofCurrent) {
    strokeColor = '#22d3ee';
    strokeWidth = 2.2;
  }

  if (isChanged) {
    strokeColor = '#f43f5e';
    strokeWidth = 2.4;
    fillColor = '#1f0d1c';
    badgeText = node.isRoot ? 'NEW ROOT' : 'CHANGED';
    badgeFill = '#fda4af';
    badgeBg = 'rgba(244, 63, 94, 0.2)';
  }

  if (isSelected) {
    strokeColor = isChanged ? '#fb7185' : '#22d3ee';
    strokeWidth = 2.8;
  } else if (isRelated && !isChanged && !isProofSibling) {
    strokeColor = node.isRoot ? 'url(#mvRootStroke)' : '#60a5fa';
    strokeWidth = 2;
  }

  const hashText = showFullHashInLabel
    ? shortenHash(node.hash, 7, 5)
    : shortenHash(node.hash, 5, 5);

  const subText = node.isRoot
    ? node.formula
    : node.isLeaf && !node.isDuplicate
      ? (node.rawData.length > 19 ? `${node.rawData.slice(0, 18)}…` : node.rawData)
      : node.formula;

  return (
    <g
      transform={`translate(${x - halfW}, ${y - halfH})`}
      onClick={() => onSelect(node)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(node);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`${node.isRoot ? 'Merkle Root' : node.label}: ${node.hash}`}
      className="cursor-pointer outline-none transition-opacity duration-200"
      style={{ opacity: isDimmed ? 0.3 : 1 }}
    >
      {/* Glow halo when selected / changed / root */}
      {(isSelected || isChanged || isProofSibling) && (
        <rect
          x="-4"
          y="-4"
          width={NODE_WIDTH + 8}
          height={NODE_HEIGHT + 8}
          rx="14"
          fill="none"
          stroke={isChanged ? '#f43f5e' : isProofSibling ? '#10b981' : '#22d3ee'}
          strokeWidth="1.5"
          opacity="0.45"
          filter="url(#mvNodeGlow)"
        />
      )}

      {/* Main Card Body */}
      <rect
        x="0"
        y="0"
        width={NODE_WIDTH}
        height={NODE_HEIGHT}
        rx="11"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
      />

      {/* Label */}
      <text
        x="11"
        y="21"
        fill={labelColor}
        fontSize="12"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        {node.isRoot && node.label.length > 8 ? 'Merkle Root' : node.label}
      </text>

      {/* Role Pill */}
      {badgeText && (
        <g transform={`translate(${NODE_WIDTH - 10}, 9)`}>
          <rect
            x={badgeText.length > 6 ? -62 : badgeText.length > 4 ? -48 : -38}
            y="0"
            width={badgeText.length > 6 ? 62 : badgeText.length > 4 ? 48 : 38}
            height="16"
            rx="5"
            fill={badgeBg}
          />
          <text
            x={badgeText.length > 6 ? -31 : badgeText.length > 4 ? -24 : -19}
            y="11"
            textAnchor="middle"
            fill={badgeFill}
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="0.04em"
            fontFamily="Inter, sans-serif"
          >
            {badgeText}
          </text>
        </g>
      )}

      {/* Shortened Hash */}
      <text
        x="11"
        y="40"
        fill="#f1f5f9"
        fontSize="11"
        fontFamily="JetBrains Mono, monospace"
      >
        {hashText}
      </text>

      {/* Formula / Raw Data Snippet */}
      <text
        x="11"
        y="56"
        fill="#94a3b8"
        fontSize="9.5"
        fontFamily="Inter, sans-serif"
      >
        {subText && subText.length > 21 ? `${subText.slice(0, 20)}…` : subText}
      </text>
    </g>
  );
}
