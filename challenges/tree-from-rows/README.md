# Tree from rows

**Topics:** hash maps, recursion and its limits, iterative tree walks (BFS, post-order DFS), validating messy input.

Data often stores a tree as flat rows that each point **up** to their parent: comments and replies, folders, org charts. Your job is to build the tree that points **down**, then answer questions about it.

```
rows (flat)                         tree (nested)

{ id: 1, parentId: null }           1
{ id: 2, parentId: 1 }              ├── 2
{ id: 3, parentId: 1 }              │   ├── 5
{ id: 4, parentId: 1 }              │   └── 6
{ id: 5, parentId: 2 }              ├── 3
{ id: 6, parentId: 2 }              └── 4
{ id: 7, parentId: 4 }                  └── 7
{ id: 8, parentId: 7 }                      └── 8
```

## What you build

| Function | Returns | Sample tree above |
| --- | --- | --- |
| `buildTree(rows)` | the list of roots, each `{ id, children }` | one root, `1` |
| `depth(node)` | nodes on the longest root-to-leaf path | `4` |
| `longestPath(node)` | ids along that path, root first; ties go to the first child | `[1, 4, 7, 8]` |
| `isBalanced(node)` | at every node, child subtree depths differ by at most 1 | `false` (under `1`: depths 2, 1, 3) |

`buildTree` must also reject bad data: a duplicate id, a parent that doesn't exist, or a cycle (including a node that is its own parent).

**Bonus:** `depth` must handle a 100,000-deep chain. Plain recursion runs out of call stack long before that.

The exact rules are in the comments at the top of each exercise file.

## Pick a language

| Language | Your file | Run the tests |
| --- | --- | --- |
| JavaScript | [`js/exercise.js`](js/exercise.js) | `npm test tree-from-rows` |
| TypeScript | [`ts/exercise.ts`](ts/exercise.ts) | `npm run ts tree-from-rows` |
| C# | [`csharp/Exercise.cs`](csharp/Exercise.cs) | `npm run cs tree-from-rows` |
| Python | [`python/exercise.py`](python/exercise.py) | `npm run py tree-from-rows` |

Names follow each language's style: `build_tree`, `longest_path` and `is_balanced` in Python, `BuildTree` and so on in C#. For bad data, C# expects an `ArgumentException` and Python a `ValueError`. The C# version uses `string` ids.

## Stuck?

[GUIDE.md](GUIDE.md) walks through how to think about it: which data structure to pick and why, where to catch each kind of bad data, and why the deep chain breaks recursion. It explains techniques without handing you the answers.

A worked answer for each language is in `solution.js`, `solution.ts`, `Solution.cs` or `solution.py`. Try first.
