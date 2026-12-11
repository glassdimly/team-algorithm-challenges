"""Reference solution. Try the exercise first!"""
from __future__ import annotations

from models import Id, Row, TreeNode


def build_tree(rows: list[Row]) -> list[TreeNode]:
    nodes: dict[Id, TreeNode] = {}
    for row in rows:
        if row.id in nodes:
            raise ValueError(f"duplicate id {row.id!r}")
        nodes[row.id] = TreeNode(row.id)

    roots: list[TreeNode] = []
    for row in rows:
        if row.parent_id is None:
            roots.append(nodes[row.id])
            continue
        parent = nodes.get(row.parent_id)
        if parent is None:
            raise ValueError(f"id {row.id!r}: parent {row.parent_id!r} not found")
        parent.children.append(nodes[row.id])

    # Every node reachable from a root is fine. Anything left over is in a cycle.
    seen = 0
    stack = list(roots)
    while stack:
        node = stack.pop()
        seen += 1
        stack.extend(node.children)
    if seen != len(nodes):
        raise ValueError("cycle detected")

    return roots


def depth(node: TreeNode) -> int:
    """Iterative (breadth-first, level by level) so deep chains can't hit the recursion limit."""
    level = [node]
    d = 0
    while level:
        d += 1
        level = [child for n in level for child in n.children]
    return d


def _depths_by_node(root: TreeNode) -> dict[TreeNode, int]:
    """Post-order without recursion: compute each node's depth after its children."""
    depths: dict[TreeNode, int] = {}
    stack: list[tuple[TreeNode, bool]] = [(root, False)]
    while stack:
        node, children_done = stack.pop()
        if children_done:
            depths[node] = 1 + max((depths[c] for c in node.children), default=0)
        else:
            stack.append((node, True))
            stack.extend((c, False) for c in node.children)
    return depths


def longest_path(root: TreeNode) -> list[Id]:
    depths = _depths_by_node(root)
    path: list[Id] = []
    node: TreeNode | None = root
    while node is not None:
        path.append(node.id)
        best: TreeNode | None = None
        for c in node.children:
            if best is None or depths[c] > depths[best]:  # > keeps the first on ties
                best = c
        node = best
    return path


def is_balanced(root: TreeNode) -> bool:
    depths = _depths_by_node(root)
    for node in depths:
        if len(node.children) < 2:
            continue
        ds = [depths[c] for c in node.children]
        if max(ds) - min(ds) > 1:
            return False
    return True
