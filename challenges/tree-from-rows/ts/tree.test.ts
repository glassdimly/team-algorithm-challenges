import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../../../lib/js/load.js';
import type * as Solution from './solution.ts';
import type { Id, TreeNode } from './types.ts';

const { buildTree, depth, longestPath, isBalanced }: typeof Solution = await load(import.meta.url);

const r = (id: Id, parentId: Id | null = null) => ({ id, parentId });
const ids = (nodes: TreeNode[]) => nodes.map((n) => n.id);
// A deliberate error: not the starter file's 'TODO', and not a TypeError or
// RangeError that came from tripping over the bad data by accident
// (e.g. reading .children of a parent that doesn't exist).
const realError = (e: unknown) =>
  e instanceof Error && e.message !== 'TODO' && !(e instanceof TypeError) && !(e instanceof RangeError);

//      1
//    / | \
//   2  3  4
//  /|     |
// 5 6     7
//         |
//         8
const SAMPLE = [r(1), r(2, 1), r(3, 1), r(4, 1), r(5, 2), r(6, 2), r(7, 4), r(8, 7)];

describe('buildTree', () => {
  test('single root', () => {
    assert.deepEqual(buildTree([r(1)]), [{ id: 1, children: [] }]);
  });

  test('empty list gives no roots', () => {
    assert.deepEqual(buildTree([]), []);
  });

  test('builds nested children in input order', () => {
    const [root] = buildTree(SAMPLE);
    assert.deepEqual(ids(root.children), [2, 3, 4]);
    assert.deepEqual(ids(root.children[0].children), [5, 6]);
    assert.deepEqual(ids(root.children[2].children[0].children), [8]);
  });

  test('child listed before its parent', () => {
    const [root] = buildTree([r(3, 2), r(2, 1), r(1)]);
    assert.equal(root.children[0].children[0].id, 3);
  });

  test('several roots', () => {
    assert.deepEqual(ids(buildTree([r('a'), r('b'), r('c', 'a')])), ['a', 'b']);
  });

  test('string ids work', () => {
    const [root] = buildTree([r('x'), r('y', 'x')]);
    assert.equal(root.children[0].id, 'y');
  });

  test('throws on a missing parent', () => {
    assert.throws(() => buildTree([r(1), r(2, 99)]), realError);
  });

  test('throws on a duplicate id', () => {
    assert.throws(() => buildTree([r(1), r(1)]), realError);
  });

  test('throws on a cycle', () => {
    assert.throws(() => buildTree([r(1), r(2, 3), r(3, 2)]), realError);
  });

  test('throws on a node that is its own parent', () => {
    assert.throws(() => buildTree([r(1, 1)]), realError);
  });
});

describe('depth', () => {
  test('single node is 1', () => {
    assert.equal(depth({ id: 1, children: [] }), 1);
  });

  test('sample tree is 4 (1 → 4 → 7 → 8)', () => {
    assert.equal(depth(buildTree(SAMPLE)[0]), 4);
  });

  test('bonus: 100,000-deep chain without stack overflow', () => {
    const rows = [r(0)];
    for (let i = 1; i < 100_000; i++) rows.push(r(i, i - 1));
    assert.equal(depth(buildTree(rows)[0]), 100_000);
  });
});

describe('longestPath', () => {
  test('single node', () => {
    assert.deepEqual(longestPath({ id: 1, children: [] }), [1]);
  });

  test('sample tree', () => {
    assert.deepEqual(longestPath(buildTree(SAMPLE)[0]), [1, 4, 7, 8]);
  });

  test('tie goes to the first child', () => {
    const [root] = buildTree([r(1), r(2, 1), r(3, 1), r(4, 2), r(5, 3)]);
    assert.deepEqual(longestPath(root), [1, 2, 4]);
  });
});

describe('isBalanced', () => {
  test('single node is balanced', () => {
    assert.equal(isBalanced({ id: 1, children: [] }), true);
  });

  test('children within 1 of each other', () => {
    const [root] = buildTree([r(1), r(2, 1), r(3, 1), r(4, 2)]);
    assert.equal(isBalanced(root), true);
  });

  test('sample is NOT balanced: under 1, child 3 has depth 1 and child 4 has depth 3', () => {
    assert.equal(isBalanced(buildTree(SAMPLE)[0]), false);
  });

  test('imbalance deep inside the tree is caught', () => {
    //   1
    //   |
    //   2
    //  / \
    // 3   4
    //     |
    //     5
    //     |
    //     6
    const [root] = buildTree([r(1), r(2, 1), r(3, 2), r(4, 2), r(5, 4), r(6, 5)]);
    assert.equal(isBalanced(root), false);
  });

  test('a straight chain is balanced (only one child at each node)', () => {
    const [root] = buildTree([r(1), r(2, 1), r(3, 2)]);
    assert.equal(isBalanced(root), true);
  });
});
