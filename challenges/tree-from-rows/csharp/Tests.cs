using Challenges.Testing;
using TreeFromRows;

static Row R(string id, string? parentId = null) => new(id, parentId);
static List<string> Ids(IEnumerable<TreeNode> nodes) => nodes.Select(n => n.Id).ToList();
static TreeNode Leaf(string id) => new(id);

//      1
//    / | \
//   2  3  4
//  /|     |
// 5 6     7
//         |
//         8
Row[] sample = [R("1"), R("2", "1"), R("3", "1"), R("4", "1"), R("5", "2"), R("6", "2"), R("7", "4"), R("8", "7")];

var t = new TestRunner("tree-from-rows");

t.Group("BuildTree", () =>
{
    t.Test("single root", () =>
    {
        var roots = Tree.BuildTree([R("1")]);
        Assert.Equal(["1"], Ids(roots));
        Assert.Equal(0, roots[0].Children.Count);
    });

    t.Test("empty list gives no roots", () => Assert.Equal(0, Tree.BuildTree([]).Count));

    t.Test("builds nested children in input order", () =>
    {
        var root = Tree.BuildTree(sample)[0];
        Assert.Equal(["2", "3", "4"], Ids(root.Children));
        Assert.Equal(["5", "6"], Ids(root.Children[0].Children));
        Assert.Equal(["8"], Ids(root.Children[2].Children[0].Children));
    });

    t.Test("child listed before its parent", () =>
    {
        var root = Tree.BuildTree([R("3", "2"), R("2", "1"), R("1")])[0];
        Assert.Equal("3", root.Children[0].Children[0].Id);
    });

    t.Test("several roots", () => Assert.Equal(["a", "b"], Ids(Tree.BuildTree([R("a"), R("b"), R("c", "a")]))));

    t.Test("throws on a missing parent", () => Assert.Throws<ArgumentException>(() => Tree.BuildTree([R("1"), R("2", "99")])));
    t.Test("throws on a duplicate id", () => Assert.Throws<ArgumentException>(() => Tree.BuildTree([R("1"), R("1")])));
    t.Test("throws on a cycle", () => Assert.Throws<ArgumentException>(() => Tree.BuildTree([R("1"), R("2", "3"), R("3", "2")])));
    t.Test("throws on a node that is its own parent", () => Assert.Throws<ArgumentException>(() => Tree.BuildTree([R("1", "1")])));
});

t.Group("Depth", () =>
{
    t.Test("single node is 1", () => Assert.Equal(1, Tree.Depth(Leaf("1"))));
    t.Test("sample tree is 4 (1 → 4 → 7 → 8)", () => Assert.Equal(4, Tree.Depth(Tree.BuildTree(sample)[0])));

    t.Test("bonus: 100,000-deep chain without stack overflow", () =>
    {
        var rows = new List<Row> { R("0") };
        for (var i = 1; i < 100_000; i++) rows.Add(R($"{i}", $"{i - 1}"));
        Assert.Equal(100_000, Tree.Depth(Tree.BuildTree(rows)[0]));
    }, isolated: true);
});

t.Group("LongestPath", () =>
{
    t.Test("single node", () => Assert.Equal(["1"], Tree.LongestPath(Leaf("1"))));
    t.Test("sample tree", () => Assert.Equal(["1", "4", "7", "8"], Tree.LongestPath(Tree.BuildTree(sample)[0])));

    t.Test("tie goes to the first child", () =>
    {
        var root = Tree.BuildTree([R("1"), R("2", "1"), R("3", "1"), R("4", "2"), R("5", "3")])[0];
        Assert.Equal(["1", "2", "4"], Tree.LongestPath(root));
    });
});

t.Group("IsBalanced", () =>
{
    t.Test("single node is balanced", () => Assert.True(Tree.IsBalanced(Leaf("1"))));

    t.Test("children within 1 of each other", () =>
        Assert.True(Tree.IsBalanced(Tree.BuildTree([R("1"), R("2", "1"), R("3", "1"), R("4", "2")])[0])));

    t.Test("sample is NOT balanced: under 1, child 3 has depth 1 and child 4 has depth 3", () =>
        Assert.False(Tree.IsBalanced(Tree.BuildTree(sample)[0])));

    t.Test("imbalance deep inside the tree is caught", () =>
    {
        //   1
        //   |
        //   2
        //  / \
        // 3   4
        //     |
        //     5
        //     |
        //     6
        var root = Tree.BuildTree([R("1"), R("2", "1"), R("3", "2"), R("4", "2"), R("5", "4"), R("6", "5")])[0];
        Assert.False(Tree.IsBalanced(root));
    });

    t.Test("a straight chain is balanced (only one child at each node)", () =>
        Assert.True(Tree.IsBalanced(Tree.BuildTree([R("1"), R("2", "1"), R("3", "2")])[0])));
});

return t.Run(args);
