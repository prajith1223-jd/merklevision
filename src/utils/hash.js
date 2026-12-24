/**
 * Web Crypto API SHA-256 hashing utilities for MerkleVision.
 * Works identically in modern browsers and Node.js (v18+).
 */

const textEncoder = new TextEncoder();

/**
 * Convert an ArrayBuffer into a lowercase hexadecimal string.
 * @param {ArrayBuffer} buffer
 * @returns {string}
 */
export function bufferToHex(buffer) {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Compute SHA-256 digest of a UTF-8 string using Web Crypto API.
 * @param {string} input
 * @returns {Promise<string>} 64-character lowercase hexadecimal digest
 */
export async function sha256(input) {
  if (input === null || input === undefined) {
    throw new Error('Cannot hash null or undefined input.');
  }

  const subtle = globalThis?.crypto?.subtle;
  if (!subtle) {
    throw new Error(
      'Web Crypto API (crypto.subtle) is unavailable in this environment. Use HTTPS or localhost.'
    );
  }

  const normalized = String(input);
  const encoded = textEncoder.encode(normalized);
  const digest = await subtle.digest('SHA-256', encoded);
  return bufferToHex(digest);
}

/**
 * Deterministically combine two hex hashes (left + right) and hash with SHA-256.
 * @param {string} leftHash
 * @param {string} rightHash
 * @returns {Promise<string>}
 */
export async function combineHashes(leftHash, rightHash) {
  if (typeof leftHash !== 'string' || typeof rightHash !== 'string') {
    throw new Error('Both left and right hashes must be strings.');
  }
  return sha256(`${leftHash.trim().toLowerCase()}${rightHash.trim().toLowerCase()}`);
}

/**
 * Shorten a full hex hash for compact node rendering.
 * @param {string} hash
 * @param {number} prefixLength
 * @param {number} suffixLength
 * @returns {string}
 */
export function shortenHash(hash, prefixLength = 6, suffixLength = 6) {
  if (!hash || typeof hash !== 'string') return '';
  if (hash.length <= prefixLength + suffixLength + 3) return hash;
  return `${hash.slice(0, prefixLength)}…${hash.slice(-suffixLength)}`;
}

/**
 * Validate whether a string is a well-formed 64-character SHA-256 hex string.
 * @param {string} value
 * @returns {boolean}
 */
export function isValidSha256Hex(value) {
  return typeof value === 'string' && /^[0-9a-f]{64}$/i.test(value.trim());
}

/**
 * Count how many hexadecimal characters differ between two equal-length hashes.
 * @param {string} hashA
 * @param {string} hashB
 * @returns {{ changedChars: number, totalChars: number, percentage: number }}
 */
export function countHexDiff(hashA, hashB) {
  if (!hashA || !hashB) {
    return { changedChars: 0, totalChars: 64, percentage: 0 };
  }
  const a = hashA.toLowerCase();
  const b = hashB.toLowerCase();
  const totalChars = Math.max(a.length, b.length);
  let changedChars = 0;
  for (let i = 0; i < totalChars; i += 1) {
    if (a[i] !== b[i]) changedChars += 1;
  }
  return {
    changedChars,
    totalChars,
    percentage: totalChars > 0 ? Math.round((changedChars / totalChars) * 1000) / 10 : 0,
  };
}

/**
 * Count how many bits differ between two SHA-256 hex strings (avalanche metric).
 * @param {string} hashA
 * @param {string} hashB
 * @returns {{ changedBits: number, totalBits: number, percentage: number }}
 */
export function countBitDiff(hashA, hashB) {
  if (!isValidSha256Hex(hashA) || !isValidSha256Hex(hashB)) {
    return { changedBits: 0, totalBits: 256, percentage: 0 };
  }
  const a = hashA.toLowerCase();
  const b = hashB.toLowerCase();
  let changedBits = 0;
  for (let i = 0; i < 64; i += 1) {
    let xor = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (xor > 0) {
      changedBits += xor & 1;
      xor >>= 1;
    }
  }
  return {
    changedBits,
    totalBits: 256,
    percentage: Math.round((changedBits / 256) * 1000) / 10,
  };
}
