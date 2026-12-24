import assert from 'node:assert/strict';
import test from 'node:test';
import { sha256, combineHashes, countBitDiff, isValidSha256Hex } from '../src/utils/hash.js';
import { buildMerkleTree, diffMerkleTrees, getNodeRelationships } from '../src/utils/merkleTree.js';
import { generateMerkleProof, verifyMerkleProof } from '../src/utils/merkleProof.js';
import { createPresetTransactions } from '../src/data/defaultTransactions.js';

test('sha256 produces deterministic known NIST vector digest', async () => {
  const digest = await sha256('abc');
  assert.equal(digest, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(isValidSha256Hex(digest), true);
});

test('empty transaction list returns empty tree metadata', async () => {
  const tree = await buildMerkleTree([]);
  assert.equal(tree.isEmpty, true);
  assert.equal(tree.root, null);
  assert.equal(tree.leafCount, 0);
  assert.equal(generateMerkleProof(tree, 0), null);
});

for (const count of [1, 2, 3, 4, 5, 8]) {
  test(`Merkle Tree and all proofs verify for ${count} transaction(s)`, async () => {
    const txs = createPresetTransactions(count);
    const tree = await buildMerkleTree(txs);

    assert.equal(tree.isEmpty, false);
    assert.equal(tree.leafCount, count);
    assert.ok(isValidSha256Hex(tree.root.hash));

    // Verify manual root calculation for key counts
    if (count === 1) {
      assert.equal(tree.root.hash, await sha256(txs[0].data));
      assert.equal(tree.height, 1);
    }

    if (count === 2) {
      const h1 = await sha256(txs[0].data);
      const h2 = await sha256(txs[1].data);
      assert.equal(tree.root.hash, await combineHashes(h1, h2));
    }

    if (count === 3) {
      const h1 = await sha256(txs[0].data);
      const h2 = await sha256(txs[1].data);
      const h3 = await sha256(txs[2].data);
      const h12 = await combineHashes(h1, h2);
      const h33 = await combineHashes(h3, h3);
      assert.equal(tree.root.hash, await combineHashes(h12, h33));
      assert.equal(tree.duplicatedCount, 1);
    }

    if (count === 4) {
      const h1 = await sha256(txs[0].data);
      const h2 = await sha256(txs[1].data);
      const h3 = await sha256(txs[2].data);
      const h4 = await sha256(txs[3].data);
      const h12 = await combineHashes(h1, h2);
      const h34 = await combineHashes(h3, h4);
      assert.equal(tree.root.hash, await combineHashes(h12, h34));
      assert.equal(tree.duplicatedCount, 0);
    }

    if (count === 5) {
      const [h1, h2, h3, h4, h5] = await Promise.all(txs.map((t) => sha256(t.data)));
      const h12 = await combineHashes(h1, h2);
      const h34 = await combineHashes(h3, h4);
      const h55 = await combineHashes(h5, h5);
      const h1234 = await combineHashes(h12, h34);
      const h5555 = await combineHashes(h55, h55);
      assert.equal(tree.root.hash, await combineHashes(h1234, h5555));
      assert.equal(tree.duplicatedCount, 2);
    }

    // Verify every single leaf's Merkle Proof passes
    for (let i = 0; i < count; i += 1) {
      const proofObj = generateMerkleProof(tree, i);
      assert.ok(proofObj);

      const ok = await verifyMerkleProof({
        transactionData: txs[i].data,
        proof: proofObj.proof,
        expectedRoot: tree.root.hash,
      });
      assert.equal(ok.valid, true, `Expected valid proof for tx index ${i} with count ${count}`);
      assert.equal(ok.computedRoot, tree.root.hash);

      // Tampered transaction string must fail
      const badTx = await verifyMerkleProof({
        transactionData: `${txs[i].data} (tampered)`,
        proof: proofObj.proof,
        expectedRoot: tree.root.hash,
      });
      assert.equal(badTx.valid, false, `Expected tampered tx to fail for index ${i}`);

      // Swapped sibling ordering must fail (when proof has steps and sibling differs)
      if (proofObj.proof.length > 0 && !proofObj.proof[0].isDuplicate) {
        const swappedProof = proofObj.proof.map((step, idx) =>
          idx === 0 ? { ...step, position: step.position === 'left' ? 'right' : 'left' } : step
        );
        const badOrder = await verifyMerkleProof({
          transactionData: txs[i].data,
          proof: swappedProof,
          expectedRoot: tree.root.hash,
        });
        assert.equal(badOrder.valid, false, `Expected wrong sibling position to fail`);
      }

      // Altered sibling hash must fail
      if (proofObj.proof.length > 0) {
        const corruptedSibling = proofObj.proof[0].hash.startsWith('0')
          ? `1${proofObj.proof[0].hash.slice(1)}`
          : `0${proofObj.proof[0].hash.slice(1)}`;
        const badSiblingProof = proofObj.proof.map((step, idx) =>
          idx === 0 ? { ...step, hash: corruptedSibling } : step
        );
        const badSibling = await verifyMerkleProof({
          transactionData: txs[i].data,
          proof: badSiblingProof,
          expectedRoot: tree.root.hash,
        });
        assert.equal(badSibling.valid, false, `Expected corrupted sibling hash to fail`);
      }
    }
  });
}

test('tampering detection identifies exact changed branch and avalanche effect', async () => {
  const original = createPresetTransactions(4);
  const tampered = original.map((tx, idx) =>
    idx === 1 ? { ...tx, data: 'Bob pays Charlie 50 BTC' } : tx
  );

  const baseTree = await buildMerkleTree(original);
  const modTree = await buildMerkleTree(tampered);
  const diff = diffMerkleTrees(baseTree, modTree);

  assert.equal(diff.rootChanged, true);
  assert.ok(diff.changedNodeIds.has('L0-1'));
  assert.ok(diff.changedNodeIds.has('L1-0'));
  assert.ok(diff.changedNodeIds.has('L2-0'));
  assert.equal(diff.changedNodeIds.has('L0-0'), false);
  assert.equal(diff.changedNodeIds.has('L0-2'), false);
  assert.equal(diff.changedNodeIds.has('L1-1'), false);

  const bitDiff = countBitDiff(baseTree.root.hash, modTree.root.hash);
  assert.ok(bitDiff.changedBits > 60 && bitDiff.changedBits < 200);

  const rel = getNodeRelationships(baseTree.nodeMap, 'L0-1');
  assert.equal(rel.parentId, 'L1-0');
  assert.equal(rel.siblingId, 'L0-0');
  assert.ok(rel.ancestorIds.has('L2-0'));
});

test('invalid hex root fails gracefully without throwing', async () => {
  const result = await verifyMerkleProof({
    transactionData: 'Alice pays Bob 10 BTC',
    proof: [],
    expectedRoot: 'not-a-valid-hash',
  });
  assert.equal(result.valid, false);
  assert.ok(result.error);
});
