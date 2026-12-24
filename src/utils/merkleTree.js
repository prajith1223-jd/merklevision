/**
 * Merkle Tree construction, odd-node duplication, relationship lookup,
 * and structural diffing utilities.
 */

import { sha256, combineHashes, countBitDiff, countHexDiff } from './hash.js';

/**
 * Normalize raw transaction input into { id, data } objects.
 * @param {Array<string | { id?: string, data: string }>} transactions
 * @returns {Array<{ id: string, data: string }>}
 */
export function normalizeTransactions(transactions) {
  if (!Array.isArray(transactions)) return [];
  return transactions
    .map((tx, index) => {
      if (typeof tx === 'string') {
        return { id: `tx-${index + 1}`, data: tx };
      }
      if (tx && typeof tx === 'object') {
        return {
          id: tx.id ? String(tx.id) : `tx-${index + 1}`,
          data: typeof tx.data === 'string' ? tx.data : String(tx.data ?? ''),
        };
      }
      return null;
    })
    .filter(Boolean);
}

/**
 * Create a human-friendly node label for educational clarity.
 */
function buildParentLabel(left, right, levelIndex, parentIndex, totalLeaves) {
  if (totalLeaves <= 8) {
    const cleanLeft = left.label.replace(/^H/, '').replace(/'$/, '');
    const cleanRight = right.label.replace(/^H/, '').replace(/'$/, '');
    if (cleanLeft.length + cleanRight.length <= 4) {
      return `H${cleanLeft}${cleanRight}`;
    }
    return `H(${cleanLeft},${cleanRight})`;
  }
  return `L${levelIndex}-${parentIndex + 1}`;
}

/**
 * Build a complete Merkle Tree from an array of transactions.
 * Odd-sized levels duplicate the final hash so every parent hashes exactly two children.
 * A single-transaction tree returns that single leaf hash as the Merkle Root.
 *
 * @param {Array<string | { id?: string, data: string }>} transactions
 * @returns {Promise<object>}
 */
export async function buildMerkleTree(transactions) {
  const normalized = normalizeTransactions(transactions);

  if (normalized.length === 0) {
    return {
      isEmpty: true,
      root: null,
      levels: [],
      nodeMap: {},
      leafCount: 0,
      totalNodes: 0,
      duplicatedCount: 0,
      height: 0,
      transactions: [],
    };
  }

  const nodeMap = {};
  const levels = [];
  let duplicatedCount = 0;

  // Level 0: Leaf hashes
  const leafHashes = await Promise.all(normalized.map((tx) => sha256(tx.data)));
  const leafLevel = normalized.map((tx, index) => {
    const id = `L0-${index}`;
    const node = {
      id,
      level: 0,
      index,
      label: `H${index + 1}`,
      hash: leafHashes[index],
      rawData: tx.data,
      txId: tx.id,
      txIndex: index,
      isLeaf: true,
      isRoot: normalized.length === 1,
      isDuplicate: false,
      duplicateOfId: null,
      parentId: null,
      leftChildId: null,
      rightChildId: null,
      leftLabel: null,
      rightLabel: null,
      formula: `SHA256(Tx ${index + 1})`,
      combinedInput: tx.data,
    };
    nodeMap[id] = node;
    return node;
  });

  levels.push(leafLevel);

  // Build parent levels iteratively until a single root remains
  let currentLevelIndex = 0;
  while (levels[currentLevelIndex].length > 1) {
    const sourceLevel = levels[currentLevelIndex];

    // If odd number of nodes, duplicate the last node for deterministic pairing
    if (sourceLevel.length % 2 === 1) {
      const lastNode = sourceLevel[sourceLevel.length - 1];
      const dupId = `L${currentLevelIndex}-${sourceLevel.length}-dup`;
      const dupNode = {
        ...lastNode,
        id: dupId,
        index: sourceLevel.length,
        label: `${lastNode.label}'`,
        isDuplicate: true,
        duplicateOfId: lastNode.id,
        isRoot: false,
        parentId: null,
        formula: `Duplicate of ${lastNode.label}`,
      };
      sourceLevel.push(dupNode);
      nodeMap[dupId] = dupNode;
      duplicatedCount += 1;
    }

    const nextLevelIndex = currentLevelIndex + 1;
    const isFinalLevel = sourceLevel.length === 2;
    const parentLevel = [];

    const pairPromises = [];
    for (let i = 0; i < sourceLevel.length; i += 2) {
      pairPromises.push(combineHashes(sourceLevel[i].hash, sourceLevel[i + 1].hash));
    }
    const pairHashes = await Promise.all(pairPromises);

    for (let i = 0; i < sourceLevel.length; i += 2) {
      const left = sourceLevel[i];
      const right = sourceLevel[i + 1];
      const parentIndex = i / 2;
      const parentId = `L${nextLevelIndex}-${parentIndex}`;
      const label = buildParentLabel(left, right, nextLevelIndex, parentIndex, normalized.length);

      const parentNode = {
        id: parentId,
        level: nextLevelIndex,
        index: parentIndex,
        label,
        hash: pairHashes[parentIndex],
        rawData: null,
        txId: null,
        txIndex: null,
        isLeaf: false,
        isRoot: isFinalLevel,
        isDuplicate: false,
        duplicateOfId: null,
        parentId: null,
        leftChildId: left.id,
        rightChildId: right.id,
        leftLabel: left.label,
        rightLabel: right.label,
        formula: `SHA256(${left.label} + ${right.label})`,
        combinedInput: `${left.hash}${right.hash}`,
      };

      left.parentId = parentId;
      right.parentId = parentId;
      nodeMap[parentId] = parentNode;
      parentLevel.push(parentNode);
    }

    levels.push(parentLevel);
    currentLevelIndex = nextLevelIndex;
  }

  const root = levels[levels.length - 1][0];
  const totalNodes = Object.keys(nodeMap).length;

  return {
    isEmpty: false,
    root,
    levels,
    nodeMap,
    leafCount: normalized.length,
    totalNodes,
    duplicatedCount,
    height: levels.length,
    transactions: normalized,
  };
}

/**
 * Retrieve direct and transitive relationships for highlighting in the tree visualizer.
 * @param {Record<string, object>} nodeMap
 * @param {string | null} nodeId
 */
export function getNodeRelationships(nodeMap, nodeId) {
  const empty = {
    selectedId: null,
    parentId: null,
    siblingId: null,
    childIds: [],
    ancestorIds: new Set(),
    descendantIds: new Set(),
    relatedEdgeKeys: new Set(),
    relatedNodeIds: new Set(),
  };

  if (!nodeId || !nodeMap || !nodeMap[nodeId]) return empty;

  const selected = nodeMap[nodeId];
  const ancestorIds = new Set();
  const descendantIds = new Set();
  const relatedEdgeKeys = new Set();
  const relatedNodeIds = new Set([nodeId]);

  const childIds = [selected.leftChildId, selected.rightChildId].filter(Boolean);
  childIds.forEach((cid) => {
    relatedNodeIds.add(cid);
    relatedEdgeKeys.add(`${nodeId}->${cid}`);
  });

  // Walk upward to root
  let curr = selected;
  while (curr.parentId && nodeMap[curr.parentId]) {
    const parent = nodeMap[curr.parentId];
    ancestorIds.add(parent.id);
    relatedNodeIds.add(parent.id);
    relatedEdgeKeys.add(`${parent.id}->${curr.id}`);
    curr = parent;
  }

  // Walk downward to leaves
  const stack = [...childIds];
  while (stack.length > 0) {
    const cid = stack.pop();
    const child = nodeMap[cid];
    if (!child) continue;
    descendantIds.add(cid);
    relatedNodeIds.add(cid);
    if (child.leftChildId) {
      relatedEdgeKeys.add(`${cid}->${child.leftChildId}`);
      stack.push(child.leftChildId);
    }
    if (child.rightChildId) {
      relatedEdgeKeys.add(`${cid}->${child.rightChildId}`);
      stack.push(child.rightChildId);
    }
  }

  // Direct sibling
  let siblingId = null;
  if (selected.parentId && nodeMap[selected.parentId]) {
    const parent = nodeMap[selected.parentId];
    siblingId = parent.leftChildId === nodeId ? parent.rightChildId : parent.leftChildId;
    if (siblingId) {
      relatedNodeIds.add(siblingId);
    }
  }

  return {
    selectedId: nodeId,
    parentId: selected.parentId,
    siblingId,
    childIds,
    ancestorIds,
    descendantIds,
    relatedEdgeKeys,
    relatedNodeIds,
  };
}

/**
 * Compare a baseline Merkle Tree against a current Merkle Tree to highlight
 * every modified node along the affected branch(es) up to the Merkle Root.
 */
export function diffMerkleTrees(baseTree, currentTree) {
  if (!baseTree || baseTree.isEmpty || !currentTree || currentTree.isEmpty) {
    return {
      hasBaseline: false,
      rootChanged: false,
      changedNodeIds: new Set(),
      changedLeafIds: new Set(),
      hexDiff: { changedChars: 0, totalChars: 64, percentage: 0 },
      bitDiff: { changedBits: 0, totalBits: 256, percentage: 0 },
      structureChanged: false,
    };
  }

  const changedNodeIds = new Set();
  const changedLeafIds = new Set();
  const structureChanged = baseTree.leafCount !== currentTree.leafCount;

  Object.entries(currentTree.nodeMap).forEach(([id, node]) => {
    const baseNode = baseTree.nodeMap[id];
    if (!baseNode || baseNode.hash !== node.hash) {
      changedNodeIds.add(id);
      if (node.isLeaf && !node.isDuplicate) {
        changedLeafIds.add(id);
      }
    }
  });

  const rootChanged = baseTree.root.hash !== currentTree.root.hash;

  return {
    hasBaseline: true,
    rootChanged,
    changedNodeIds,
    changedLeafIds,
    hexDiff: countHexDiff(baseTree.root.hash, currentTree.root.hash),
    bitDiff: countBitDiff(baseTree.root.hash, currentTree.root.hash),
    structureChanged,
  };
}
