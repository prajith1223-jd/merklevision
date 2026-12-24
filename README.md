# MerkleVision

An interactive **Merkle Tree Demonstrator** available as both a **web app** and a **native desktop app (Electron)**. Built with React, Vite, Tailwind CSS, Framer Motion, Lucide React, SVG, and the Web Crypto API (`SHA-256`).

## Features

- **Tree & Transactions Workspace**: Add, edit, delete, or bulk-paste transactions (one per line), load quick presets (`1`, `2`, `3`, `4`, `5`, `8` tx), and inspect the live SVG Merkle Tree with full 64-character SHA-256 hashes and parent/child/sibling highlights.
- **Step-by-Step Demo & Final Answer**: Play through every bottom-up hash calculation (`H1`, odd duplicates like `H3'`, combined parent pairs, and the Final Merkle Root) with progressive SVG highlighting, speed controls, and a downloadable `.txt` report.
- **Merkle Proof Verifier**: Generates authentic proofs and runs real SHA-256 verification with editable candidate transactions, expected roots, sibling hashes, and Left/Right order toggles.
- **Tamper Lab**: Compares the current tree against a saved baseline snapshot, highlights modified branches in the SVG tree, and displays bit/hex avalanche metrics.
- **Hash Explorer**: Search and filter full 64-character SHA-256 digests across roots, intermediate nodes, leaves, and odd duplicates.
- **Reference Guide**: Covers core Merkle Tree concepts, Bitcoin block header anatomy, proof-path diagrams, and SPV scaling efficiency.
- **Settings**:
  - **Themes**: Light Slate (default), Dark Navy, and Midnight Violet
  - **Languages**: English, Hindi (हिन्दी), Tamil (தமிழ்), and Spanish (Español)
  - **Clear Data**: Clear transactions only or reset all data and preferences to defaults

## Tech Stack

- React 19 + Vite 6
- Tailwind CSS v4
- Framer Motion & Lucide React
- Web Crypto API (`SHA-256`)
- Electron (desktop wrapper)

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run as a Web App
```bash
npm run dev
```
Open `http://localhost:5173/` in your browser.

### 3. Run as a Desktop App (Electron)
```bash
npm run desktop        # Build and open the native desktop window
npm run desktop:launch # Re-open using the existing build
```

### 4. Run Unit Tests & Production Build
```bash
npm test
npm run build
```

All cryptographic tests verify NIST SHA-256 vectors, empty trees, transaction counts `1, 2, 3, 4, 5, and 8`, odd-node duplication, proof verification, wrong sibling order detection, and tampering cascades.

## License

MIT
