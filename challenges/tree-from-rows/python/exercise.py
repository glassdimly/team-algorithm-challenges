"""Build a tree from a flat list, then walk it.

Run: npm run py tree-from-rows   (re-run on save: npm run py -- --watch tree)
"""
from __future__ import annotations

from models import Id, Row, TreeNode


def build_tree(rows: list[Row]) -> list[TreeNode]:
    """Turn flat rows into trees.

        build_tree([Row(1), Row(2, parent_id=1), Row(3, parent_id=1)])
        → [TreeNode(1, children=[TreeNode(2), TreeNode(3)])]

    - Returns a LIST of roots (rows whose parent_id is None).
    - Rows can come in any order: a child may appear before its parent.
    - Children keep the order they had in the input.
    - Raise a ValueError if: an id appears twice, a parent_id points to an id
      that doesn't exist, or there is a cycle (1 → 2 → 1).
    """
    raise NotImplementedError


def depth(node: TreeNode) -> int:
    """Number of nodes on the longest root-to-leaf path.

    A single node with no children → 1.
    Bonus test: a 100,000-deep chain must not hit Python's recursion limit.
    """
    raise NotImplementedError


def longest_path(node: TreeNode) -> list[Id]:
    """The ids along the longest root-to-leaf path, root first.

    If two branches tie, take the one that comes first in children.
        1 ─┬─ 2 ── 4
           └─ 3          → [1, 2, 4]
    """
    raise NotImplementedError


def is_balanced(node: TreeNode) -> bool:
    """Balanced = at EVERY node, the depths of its child subtrees differ by at
    most 1. A node with 0 or 1 children is fine at that node (but its child
    still has to be balanced itself).
    """
    raise NotImplementedError
