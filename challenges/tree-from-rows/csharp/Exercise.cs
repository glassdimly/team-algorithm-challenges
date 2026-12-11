// Build a tree from a flat list, then walk it.
// Run: npm run cs tree-from-rows      (re-run on save: npm run cs -- --watch tree)
namespace TreeFromRows;

public static class Tree
{
    /// <summary>
    /// Turn flat rows into trees.
    ///
    ///   BuildTree([
    ///     new Row("1", null),
    ///     new Row("2", "1"),
    ///     new Row("3", "1"),
    ///   ])
    ///   → [ 1 → [ 2, 3 ] ]   (one root, "1", whose Children are "2" and "3")
    ///
    /// - Returns a LIST of roots (rows whose ParentId is null).
    /// - Rows can come in any order: a child may appear before its parent.
    /// - Children keep the order they had in the input.
    /// - Throw an ArgumentException if: an id appears twice, a ParentId points
    ///   to an id that doesn't exist, or there is a cycle (1 → 2 → 1).
    /// </summary>
    public static List<TreeNode> BuildTree(IReadOnlyList<Row> rows)
    {
        throw new NotImplementedException();
    }

    /// <summary>
    /// Number of nodes on the longest root-to-leaf path.
    /// A single node with no children → 1.
    /// Bonus test: a 100,000-deep chain must not blow the call stack.
    /// </summary>
    public static int Depth(TreeNode node)
    {
        throw new NotImplementedException();
    }

    /// <summary>
    /// The ids along the longest root-to-leaf path, root first.
    /// If two branches tie, take the one that comes first in Children.
    ///   1 ─┬─ 2 ── 4
    ///      └─ 3          → [ "1", "2", "4" ]
    /// </summary>
    public static List<string> LongestPath(TreeNode node)
    {
        throw new NotImplementedException();
    }

    /// <summary>
    /// Balanced = at EVERY node, the depths of its child subtrees differ by
    /// at most 1. A node with 0 or 1 children is fine at that node (but its
    /// child still has to be balanced itself).
    /// </summary>
    public static bool IsBalanced(TreeNode node)
    {
        throw new NotImplementedException();
    }
}
