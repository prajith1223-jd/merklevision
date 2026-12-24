export const LEARNING_TOPICS = [
  {
    id: 'what-is-merkle-tree',
    category: 'Fundamentals',
    title: 'What is a Merkle Tree?',
    summary:
      'A binary hash tree that summarizes an entire dataset—such as thousands of blockchain transactions—into a single 256-bit fingerprint.',
    accent: 'cyan',
    details: [
      'Proposed by Ralph Merkle in 1979, a Merkle Tree repeatedly pairs cryptographic hashes from the bottom up until only one root hash remains.',
      'Each node above the bottom row is computed by concatenating its two children and applying SHA-256: Parent = SHA256(Left + Right).',
      'Because SHA-256 is collision-resistant and exhibits the avalanche effect, changing a single character in any transaction produces a completely different root.',
    ],
    formula: 'H12 = SHA256(H1 + H2)  →  Root = SHA256(H12 + H34)',
  },
  {
    id: 'leaf-node',
    category: 'Anatomy',
    title: 'What is a Leaf Node?',
    summary:
      'The bottom-most nodes of the tree, each holding the cryptographic SHA-256 hash of a single raw transaction.',
    accent: 'purple',
    details: [
      'Every transaction in a block produces exactly one leaf node: H1 = SHA256(Tx 1), H2 = SHA256(Tx 2), and so on.',
      'Hashing transactions first guarantees fixed 64-character hex lengths (256 bits) regardless of whether a transaction is 10 bytes or 10 kilobytes.',
      'When a block contains an odd number of transactions, the final leaf hash is duplicated so every pair stays balanced.',
    ],
    formula: 'Leaf H1 = SHA256("Alice pays Bob 10 BTC")',
  },
  {
    id: 'parent-node',
    category: 'Anatomy',
    title: 'What is a Parent Node?',
    summary:
      'An intermediate hash created by concatenating two child hashes in strict left-to-right order and hashing the result.',
    accent: 'blue',
    details: [
      'Order matters strictly: SHA256(H1 + H2) produces a completely different value than SHA256(H2 + H1).',
      'Parent nodes act as cryptographic checkpoints binding both subtrees beneath them.',
      'If any node in either child subtree changes, the parent hash invalidates and propagates the change all the way to the root.',
    ],
    formula: 'Parent = SHA256(LeftChildHash + RightChildHash)',
  },
  {
    id: 'merkle-root',
    category: 'Integrity',
    title: 'What is a Merkle Root?',
    summary:
      'The single top-level hash stored inside every block header that cryptographically commits to every transaction in that block.',
    accent: 'emerald',
    details: [
      'Even if a block holds 4,000+ transactions, the Merkle Root is always just 32 bytes (64 hex characters).',
      'Bitcoin miners include the Merkle Root inside the 80-byte block header and seal it with Proof-of-Work.',
      'Comparing two Merkle Roots tells you instantaneously whether two copies of a block contain the exact same ordered transactions.',
    ],
    formula: 'Block Header = [PrevHash | MerkleRoot | Timestamp | Nonce]',
  },
  {
    id: 'merkle-proof',
    category: 'Verification',
    title: 'What is a Merkle Proof?',
    summary:
      'A compact list of sibling hashes and left/right directions that lets anyone prove a transaction belongs to a block in O(log n) steps.',
    accent: 'cyan',
    details: [
      'To prove Tx 2 is inside a 4-transaction block, you only need two sibling hashes: H1 (left) and H34 (right).',
      'For a block of 1,000,000 transactions, downloading all transactions would take hundreds of MB—a Merkle Proof needs only 20 hashes (640 bytes).',
      'A verifier hashes the candidate transaction, combines it with each sibling in exact order, and checks if the final result equals the trusted Merkle Root.',
    ],
    formula: 'Proof size = ⌈log₂(N)⌉ sibling hashes',
  },
  {
    id: 'why-bitcoin-uses',
    category: 'Blockchain',
    title: 'Why are Merkle Trees used in Bitcoin?',
    summary:
      'They enable lightweight SPV wallets, tamper-evident block headers, and fast synchronization across decentralized nodes.',
    accent: 'purple',
    details: [
      'Simple Payment Verification (SPV): Mobile wallets only download ~80-byte block headers instead of the full 600+ GB blockchain.',
      'Efficiency: Checking if a payment is confirmed requires logarithmic work instead of scanning thousands of transactions.',
      'Security: Miners cannot silently swap, drop, or reorder a transaction without breaking the Merkle Root and invalidating the Proof-of-Work hash.',
    ],
    formula: 'Full Block: ~2 MB  vs  SPV Proof: < 1 KB',
  },
  {
    id: 'how-verification-works',
    category: 'Workflow',
    title: 'How does transaction verification work?',
    summary:
      'Four deterministic steps connect a single payment string to the immutable root inside a block header.',
    accent: 'blue',
    details: [
      '1. Hash the candidate transaction using SHA-256 to obtain its leaf hash.',
      '2. For each step in the proof, concatenate the current hash with the provided sibling hash on the indicated side (left or right).',
      '3. Hash the concatenated string with SHA-256 to compute the parent hash at the next level.',
      '4. Compare the final computed hash to the expected Merkle Root: exact match means VERIFIED; any difference means FAILED.',
    ],
    formula: 'Verify: RecomputedRoot === ExpectedMerkleRoot',
  },
];

export const BITCOIN_SCALE_EXAMPLES = [
  { transactions: '4 tx', proofHashes: 2, bytes: '64 B', savings: '50%' },
  { transactions: '16 tx', proofHashes: 4, bytes: '128 B', savings: '75%' },
  { transactions: '1,024 tx', proofHashes: 10, bytes: '320 B', savings: '99.0%' },
  { transactions: '1,048,576 tx', proofHashes: 20, bytes: '640 B', savings: '99.998%' },
];
