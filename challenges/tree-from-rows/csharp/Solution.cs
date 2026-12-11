// Reference solution. Try the exercise first!
namespace TreeFromRows;

public static class Tree
{
    public static List<TreeNode> BuildTree(IReadOnlyList<Row> rows)
    {
        var nodes = new Dictionary<string, TreeNode>();
        foreach (var row in rows)
        {
            if (!nodes.TryAdd(row.Id, new TreeNode(row.Id)))
                throw new ArgumentException($"duplicate id {row.Id}");
        }

        var roots = new List<TreeNode>();
        foreach (var row in rows)
        {
            if (row.ParentId is null)
            {
                roots.Add(nodes[row.Id]);
                continue;
            }
            if (!nodes.TryGetValue(row.ParentId, out var parent))
                throw new ArgumentException($"id {row.Id}: parent {row.ParentId} not found");
            parent.Children.Add(nodes[row.Id]);
        }

        // Every node reachable from a root is fine. Anything left over is in a cycle.
        var seen = 0;
        var stack = new Stack<TreeNode>(roots);
        while (stack.Count > 0)
        {
            var node = stack.Pop();
            seen++;
            foreach (var c in node.Children) stack.Push(c);
        }
        if (seen != nodes.Count) throw new ArgumentException("cycle detected");

        return roots;
    }

    // Iterative (breadth-first, level by level) so deep chains can't overflow the stack.
    public static int Depth(TreeNode node)
    {
        var level = new List<TreeNode> { node };
        var d = 0;
        while (level.Count > 0)
        {
            d++;
            level = level.SelectMany(n => n.Children).ToList();
        }
        return d;
    }

    // Post-order without recursion: compute each node's depth after its children.
    static Dictionary<TreeNode, int> DepthsByNode(TreeNode root)
    {
        var depths = new Dictionary<TreeNode, int>();
        var stack = new Stack<(TreeNode Node, bool ChildrenDone)>();
        stack.Push((root, false));
        while (stack.Count > 0)
        {
            var (node, childrenDone) = stack.Pop();
            if (childrenDone)
            {
                var deepest = 0;
                foreach (var c in node.Children) deepest = Math.Max(deepest, depths[c]);
                depths[node] = 1 + deepest;
            }
            else
            {
                stack.Push((node, true));
                foreach (var c in node.Children) stack.Push((c, false));
            }
        }
        return depths;
    }

    public static List<string> LongestPath(TreeNode root)
    {
        var depths = DepthsByNode(root);
        var path = new List<string>();
        TreeNode? node = root;
        while (node is not null)
        {
            path.Add(node.Id);
            TreeNode? best = null;
            foreach (var c in node.Children)
            {
                if (best is null || depths[c] > depths[best]) best = c; // > keeps the first on ties
            }
            node = best;
        }
        return path;
    }

    public static bool IsBalanced(TreeNode root)
    {
        var depths = DepthsByNode(root);
        foreach (var (node, _) in depths)
        {
            if (node.Children.Count < 2) continue;
            var ds = node.Children.Select(c => depths[c]).ToList();
            if (ds.Max() - ds.Min() > 1) return false;
        }
        return true;
    }
}
