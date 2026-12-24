/**
 * Real cryptographic Merkle Proof generation and verification.
 * No mocked or simulated results — every step executes Web Crypto SHA-256.
 */

import { combineHashes, isValidSha256Hex, sha256 } from './hash.js';

/**
 * Generate a Merkle Proof (authentication path) for a given leaf transaction.
 * @param {object} tree - Result of buildMerkleTree()
 * @param {string | number} txIdOrIndex - Transaction ID or 0-based leaf index
 * @returns {object | null}
 */
export function generateMerkleProof(tree, txIdOrIndex) {
  if (!tree || tree.isEmpty || !tree.levels.length) return null;

  const realLeaves = tree.levels[0].filter((node) => !node.isDuplicate);
  let targetIndex = -1;

  if (typeof txIdOrIndex === 'number') {
    targetIndex = txIdOrIndex >= 0 && txIdOrIndex < realLeaves.length ? txIdOrIndex : -1;
  } else {
    targetIndex = realLeaves.findIndex((node) => node.txId === txIdOrIndex);
  }

  if (targetIndex === -1) return null;

  const leaf = realLeaves[targetIndex];
  const proof = [];
  let currentIndex = targetIndex;

  for (let level = 0; level < tree.levels.length - 1; level += 1) {
    const levelNodes = tree.levels[level];
    const isRightChild = currentIndex % 2 === 1;
    const siblingIndex = isRightChild ? currentIndex - 1 : currentIndex + 1;
    const currentNode = levelNodes[currentIndex];
    const siblingNode = levelNodes[siblingIndex];

    if (!siblingNode) {
      throw new Error(`Missing sibling node at level ${level}, index ${siblingIndex}.`);
    }

    const parentNode = tree.nodeMap[currentNode.parentId];

    proof.push({
      step: level + 1,
      level,
      position: isRightChild ? 'left' : 'right',
      hash: siblingNode.hash,
      siblingId: siblingNode.id,
      siblingLabel: siblingNode.label,
      isDuplicate: Boolean(siblingNode.isDuplicate),
      currentId: currentNode.id,
      currentLabel: currentNode.label,
      currentHash: currentNode.hash,
      parentId: parentNode ? parentNode.id : null,
      parentLabel: parentNode ? parentNode.label : `L${level + 1}`,
      resultingHash: parentNode ? parentNode.hash : null,
    });

    currentIndex = Math.floor(currentIndex / 2);
  }

  return {
    txId: leaf.txId,
    txIndex: targetIndex,
    txData: leaf.rawData,
    leafId: leaf.id,
    leafLabel: leaf.label,
    leafHash: leaf.hash,
    rootHash: tree.root.hash,
    rootLabel: tree.root.label,
    leafCount: realLeaves.length,
    proof,
  };
}

/**
 * Independently verify a Merkle Proof by recomputing SHA-256 hashes from the leaf
 * up to the Merkle Root using exact sibling ordering.
 *
 * @param {object} params
 * @param {string} [params.transactionData] - Raw transaction string (hashed if provided)
 * @param {string} [params.leafHash] - Optional explicit leaf hash (overrides transactionData if useRawLeafHash is true)
 * @param {Array<{ position: 'left' | 'right', hash: string, siblingLabel?: string, isDuplicate?: boolean }>} params.proof
 * @param {string} params.expectedRoot - Expected 64-char hex Merkle Root
 * @returns {Promise<object>}
 */
export async function verifyMerkleProof({
  transactionData,
  leafHash,
  proof = [],
  expectedRoot,
}) {
  const normalizedExpected = typeof expectedRoot === 'string' ? expectedRoot.trim().toLowerCase() : '';

  if (!isValidSha256Hex(normalizedExpected)) {
    return {
      valid: false,
      computedRoot: null,
      expectedRoot: normalizedExpected,
      initialLeafHash: null,
      steps: [],
      error: 'Expected Merkle Root is not a valid 64-character hexadecimal SHA-256 hash.',
    };
  }

  let currentHash;
  try {
    if (typeof transactionData === 'string') {
      currentHash = await sha256(transactionData);
    } else if (leafHash && isValidSha256Hex(leafHash)) {
      currentHash = leafHash.trim().toLowerCase();
    } else {
      return {
        valid: false,
        computedRoot: null,
        expectedRoot: normalizedExpected,
        initialLeafHash: null,
        steps: [],
        error: 'Provide either valid transaction data or a valid 64-character leaf hash.',
      };
    }
  } catch (err) {
    return {
      valid: false,
      computedRoot: null,
      expectedRoot: normalizedExpected,
      initialLeafHash: null,
      steps: [],
      error: err.message || 'Failed to compute initial leaf hash.',
    };
  }

  const initialLeafHash = currentHash;
  const steps = [];

  for (let i = 0; i < proof.length; i += 1) {
    const step = proof[i];
    const siblingHash = typeof step?.hash === 'string' ? step.hash.trim().toLowerCase() : '';
    const position = step?.position === 'left' ? 'left' : 'right';

    if (!isValidSha256Hex(siblingHash)) {
      return {
        valid: false,
        computedRoot: null,
        expectedRoot: normalizedExpected,
        initialLeafHash,
        steps,
        error: `Proof step ${i + 1} contains an invalid SHA-256 sibling hash.`,
      };
    }

    const leftHash = position === 'left' ? siblingHash : currentHash;
    const rightHash = position === 'left' ? currentHash : siblingHash;
    const computedHash = await combineHashes(leftHash, rightHash);

    steps.push({
      step: i + 1,
      level: step.level ?? i,
      position,
      siblingHash,
      siblingLabel: step.siblingLabel || `S${i + 1}`,
      isDuplicate: Boolean(step.isDuplicate),
      inputCurrentHash: currentHash,
      leftHash,
      rightHash,
      computedHash,
      matchesOriginalParent: step.resultingHash
        ? computedHash === step.resultingHash.toLowerCase()
        : null,
    });

    currentHash = computedHash;
  }

  const valid = currentHash === normalizedExpected;

  return {
    valid,
    computedRoot: currentHash,
    expectedRoot: normalizedExpected,
    initialLeafHash,
    steps,
    error: null,
    reason: valid
      ? 'Computed root matches the expected Merkle Root bit-for-bit.'
      : 'Computed root does not match the expected Merkle Root. Data, sibling hash, ordering, or root was altered.',
  };
}
