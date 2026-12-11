// Build a tree from a flat list, then walk it.
// Run: npm run ts tree-from-rows   (add --watch to re-run on save: npm run ts -- --watch tree)

import type { Id, Row, TreeNode } from './types.ts';

/**
 * Turn flat rows into trees.
 *
 *   buildTree([
 *     { id: 1, parentId: null },
 *     { id: 2, parentId: 1 },
 *     { id: 3, parentId: 1 },
 *   ])
 *   → [ { id: 1, children: [ { id: 2, children: [] }, { id: 3, children: [] } ] } ]
 *
 * - Returns an ARRAY of roots (rows whose parentId is null).
 * - Rows can come in any order: a child may appear before its parent.
 * - Children keep the order they had in the input.
 * - Throw an Error if: an id appears twice, a parentId points to an id
 *   that doesn't exist, or there is a cycle (1 → 2 → 1).
 */
export function buildTree(rows: Row[]): TreeNode[] {
  throw new Error('TODO');
}

/**
 * Number of nodes on the longest root-to-leaf path.
 * A single node with no children → 1.
 * Bonus test: a 100,000-deep chain must not blow the call stack.
 */
export function depth(node: TreeNode): number {
  throw new Error('TODO');
}

/**
 * The ids along the longest root-to-leaf path, root first.
 * If two branches tie, take the one that comes first in children.
 *   1 ─┬─ 2 ── 4
 *      └─ 3          → [1, 2, 4]
 */
export function longestPath(node: TreeNode): Id[] {
  throw new Error('TODO');
}

/**
 * Balanced = at EVERY node, the depths of its child subtrees differ by
 * at most 1. A node with 0 or 1 children is fine at that node (but its
 * child still has to be balanced itself).
 */
export function isBalanced(node: TreeNode): boolean {
  throw new Error('TODO');
}
