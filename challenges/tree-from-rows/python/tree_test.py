import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../lib/python"))

from minitest import TestRunner, assert_equal, assert_false, assert_raises, assert_true, load  # noqa: E402
from models import Row, TreeNode  # noqa: E402

tree = load(__file__)
build_tree, depth, longest_path, is_balanced = tree.build_tree, tree.depth, tree.longest_path, tree.is_balanced


def r(id, parent_id=None):
    return Row(id, parent_id)


def ids(nodes):
    return [n.id for n in nodes]


#      1
#    / | \
#   2  3  4
#  /|     |
# 5 6     7
#         |
#         8
SAMPLE = [r(1), r(2, 1), r(3, 1), r(4, 1), r(5, 2), r(6, 2), r(7, 4), r(8, 7)]

t = TestRunner("tree-from-rows")

with t.group("build_tree"):

    @t.test("single root")
    def _():
        roots = build_tree([r(1)])
        assert_equal([1], ids(roots))
        assert_equal([], roots[0].children)

    @t.test("empty list gives no roots")
    def _():
        assert_equal([], build_tree([]))

    @t.test("builds nested children in input order")
    def _():
        [root] = build_tree(SAMPLE)
        assert_equal([2, 3, 4], ids(root.children))
        assert_equal([5, 6], ids(root.children[0].children))
        assert_equal([8], ids(root.children[2].children[0].children))

    @t.test("child listed before its parent")
    def _():
        [root] = build_tree([r(3, 2), r(2, 1), r(1)])
        assert_equal(3, root.children[0].children[0].id)

    @t.test("several roots")
    def _():
        assert_equal(["a", "b"], ids(build_tree([r("a"), r("b"), r("c", "a")])))

    @t.test("string ids work")
    def _():
        [root] = build_tree([r("x"), r("y", "x")])
        assert_equal("y", root.children[0].id)

    @t.test("raises on a missing parent")
    def _():
        assert_raises(ValueError, lambda: build_tree([r(1), r(2, 99)]))

    @t.test("raises on a duplicate id")
    def _():
        assert_raises(ValueError, lambda: build_tree([r(1), r(1)]))

    @t.test("raises on a cycle")
    def _():
        assert_raises(ValueError, lambda: build_tree([r(1), r(2, 3), r(3, 2)]))

    @t.test("raises on a node that is its own parent")
    def _():
        assert_raises(ValueError, lambda: build_tree([r(1, 1)]))


with t.group("depth"):

    @t.test("single node is 1")
    def _():
        assert_equal(1, depth(TreeNode(1)))

    @t.test("sample tree is 4 (1 → 4 → 7 → 8)")
    def _():
        assert_equal(4, depth(build_tree(SAMPLE)[0]))

    @t.test("bonus: 100,000-deep chain without hitting the recursion limit")
    def _():
        rows = [r(0)] + [r(i, i - 1) for i in range(1, 100_000)]
        assert_equal(100_000, depth(build_tree(rows)[0]))


with t.group("longest_path"):

    @t.test("single node")
    def _():
        assert_equal([1], longest_path(TreeNode(1)))

    @t.test("sample tree")
    def _():
        assert_equal([1, 4, 7, 8], longest_path(build_tree(SAMPLE)[0]))

    @t.test("tie goes to the first child")
    def _():
        [root] = build_tree([r(1), r(2, 1), r(3, 1), r(4, 2), r(5, 3)])
        assert_equal([1, 2, 4], longest_path(root))


with t.group("is_balanced"):

    @t.test("single node is balanced")
    def _():
        assert_true(is_balanced(TreeNode(1)))

    @t.test("children within 1 of each other")
    def _():
        assert_true(is_balanced(build_tree([r(1), r(2, 1), r(3, 1), r(4, 2)])[0]))

    @t.test("sample is NOT balanced: under 1, child 3 has depth 1 and child 4 has depth 3")
    def _():
        assert_false(is_balanced(build_tree(SAMPLE)[0]))

    @t.test("imbalance deep inside the tree is caught")
    def _():
        #   1
        #   |
        #   2
        #  / \
        # 3   4
        #     |
        #     5
        #     |
        #     6
        [root] = build_tree([r(1), r(2, 1), r(3, 2), r(4, 2), r(5, 4), r(6, 5)])
        assert_false(is_balanced(root))

    @t.test("a straight chain is balanced (only one child at each node)")
    def _():
        assert_true(is_balanced(build_tree([r(1), r(2, 1), r(3, 2)])[0]))


t.run()
