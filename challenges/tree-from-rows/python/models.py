from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional, Union

Id = Union[int, str]


@dataclass(frozen=True)
class Row:
    """One flat input row: who I am, and who my parent is (None for a root)."""

    id: Id
    parent_id: Optional[Id] = None


@dataclass(eq=False)  # compare nodes by identity, so they can be dict keys
class TreeNode:
    """One node of the built tree."""

    id: Id
    children: list[TreeNode] = field(default_factory=list)
