namespace TreeFromRows;

/// One flat input row: who I am, and who my parent is (null for a root).
public record Row(string Id, string? ParentId);

/// One node of the built tree.
public class TreeNode(string id)
{
    public string Id { get; } = id;
    public List<TreeNode> Children { get; } = [];
}
