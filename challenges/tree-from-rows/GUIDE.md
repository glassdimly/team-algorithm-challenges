# The tree task: a study guide

*For this challenge's `exercise` file, in any language. How to think about it, which data structures to pick and why, and how to make each part fast. It explains the techniques with small snippets; it does not hand you the finished functions.*

## 1. What you're building

You get a **flat list**: every row says who it is and who its parent is. You turn it into a **tree**: objects that hold their children.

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

This is how trees are stored almost everywhere in real life: database tables (comments and replies, folders, org charts, Drupal menu links and taxonomy terms), JSON from APIs, file systems. Rows point **up** to their parent; your code builds the links **down** to the children.

**Words you'll see:** a *node* is one item. The *root* has no parent. A *leaf* has no children. *Depth* is how many nodes are on a path from the root down. A *subtree* is a node plus everything below it.

## 2. The key data structure: a Map from id to node

The whole task hinges on one question you'll ask over and over: **"given this parentId, where is that node?"** How fast you can answer it decides how fast everything is.

| Way to find a node by id | Cost per lookup | Total for n rows | Verdict |
| --- | --- | --- | --- |
| `rows.find(r => r.id === parentId)` | looks through the list: O(n) | O(n²): 10,000 rows = 100 million checks | too slow |
| Plain object `byId[id]` | O(1) | O(n) | works, with gotchas (below) |
| **`Map`**: `byId.get(id)` | **O(1)** | **O(n)** | **best choice** |

**Why `Map` over a plain object:**

• **Keys keep their type.** An object turns every key into a string, so the ids `1` and `'1'` collide. A `Map` keeps them apart. Your tests use both number and string ids.

• **No inherited keys.** `{}` already "has" keys like `constructor` and `toString`, so `byId['constructor']` finds a function, not undefined. A `Map` starts truly empty.

• **`has`, `get`, `set` and `size` are built in**, and it's designed for adding and looking up many keys quickly.

```
const byId = new Map();
byId.set(1, { id: 1, children: [] });
byId.get(1);      // → the node object
byId.has(99);     // → false
byId.size;        // → 1
```

**The node itself** is a small object: `{ id, children: [] }`. The `children` array is the downward link. The same node object is held by the `Map` *and* by its parent's `children` array, so the Map is an index into the tree, not a copy of it.

## 3. Building the tree: two passes

Rows can come in **any order**: a child can show up before its parent. If you try to attach each child as you read it, its parent might not exist yet. The clean fix is **two passes** over the rows:

| Pass | What it does | Why |
| --- | --- | --- |
| **1. Create** | Make a node for every row and put it in the Map. | After this, every node exists, so any lookup will find it, whatever order the rows were in. |
| **2. Link** | For each row: if `parentId` is null, it's a root. Otherwise look up the parent and push this node onto its `children`. | Pass 1 guarantees the parent is in the Map, unless the data is bad (see section 4). |

Each pass touches every row once, and each Map operation is O(1), so building is **O(n)** overall: double the rows, double the time.

**Children stay in input order** for free: pass 2 walks the rows in order and pushes each child as it goes. One of the tests checks this, and `longestPath` relies on it for ties.

> [!TIP]
> **One-pass version (optional)**
>
> You *can* do it in one pass: when a row's parent isn't in the Map yet, create a placeholder node for it and fill it in when its row arrives. It's slightly faster, but the bookkeeping is trickier (a placeholder whose row never arrives = missing parent). Two passes is clearer; use it.

## 4. Bad data: what to check and where

Real data is messy. The tests expect a thrown `Error` for four kinds of bad input. Each one has a natural place to be caught:

| Problem | Example | Where to catch it |
| --- | --- | --- |
| Duplicate id | two rows with `id: 1` | Pass 1: the Map already `has` that id. |
| Missing parent | `parentId: 99`, no row 99 | Pass 2: `get(parentId)` comes back `undefined`. |
| Own parent | `{ id: 1, parentId: 1 }` | It's the smallest possible cycle, so the cycle check catches it. |
| Cycle | 2's parent is 3, 3's parent is 2 | After pass 2 (below). |

### Spotting a cycle

Nodes in a cycle **can't be reached from any root**: follow their parents upward and you go round in a loop forever instead of arriving at a root. So:

1. Starting from the roots, walk down through `children` and **count** every node you reach.

2. If that count is less than `byId.size`, some nodes were unreachable, which means there's a cycle.

That's one extra O(n) walk. It also needs no recursion (see section 5), so a huge tree can't crash it.

> [!WARNING]
> **Watch out**
>
> Use a **stack or queue** for this walk, not recursion, for the same reason as in section 5. And don't spread a huge `children` array into `push(...)`: `stack.push(...bigArray)` passes every item as a separate argument, and JS limits how many arguments a call can take (roughly 100,000+). A `for...of` loop that pushes one at a time is always safe.

## 5. Walking the tree: recursion, and its limit

Trees are **recursive**: a node's children are trees too. So the natural way to write `depth` is "1 for me, plus the deepest of my children":

```
// the textbook version: clear, but see the warning below
function depth(node) {
  let deepest = 0;
  for (const child of node.children) deepest = Math.max(deepest, depth(child));
  return 1 + deepest;
}
```

Each call waits for its children's calls to finish. The waiting calls pile up on the **call stack**, one per level of the tree.

> [!WARNING]
> **The call stack has a size limit**
>
> Node allows roughly **10,000 nested calls** (it depends on the frame size). A tree 100,000 levels deep makes 100,000 nested calls and crashes with `RangeError: Maximum call stack size exceeded`. That's exactly what the bonus test checks. I tried the textbook version above on it: it crashes.
>
> Real data does this: a comment thread where every reply answers the one before, a linked list stored as a tree, or bad data that's almost a chain.

The fix is to **manage the stack yourself**: keep a plain array of "nodes still to visit" and loop until it's empty. An array can hold millions of items; the call stack can't.

### Three ways to walk without recursion

| Walk | Data structure | Visits | Good for |
| --- | --- | --- | --- |
| **Breadth-first (BFS)** | queue: add at the back, take from the front | level by level: root, then all depth 2, then all depth 3… | `depth` (count the levels), cycle check |
| **Depth-first (DFS)** | stack: add and take at the back (`push`/`pop`) | goes deep down one branch, then backs up | visiting everything, cycle check |
| **Post-order DFS** | stack + a "children done?" flag | a node only *after* all its children | anything that needs the children's answers first: `longestPath`, `isBalanced` |

### BFS for depth: count the levels

Hold one whole level at a time. Each round, replace the level with all of its children, and count the rounds until there's nothing left:

```
level = [root]          → round 1
level = [2, 3, 4]       → round 2
level = [5, 6, 7]       → round 3
level = [8]             → round 4
level = []              → stop: depth is 4
```

> [!TIP]
> **Queues and shift()**
>
> If you build a queue with `queue.shift()` to take from the front, every `shift` moves all the remaining items down one place: O(n) per call, O(n²) overall. Either keep a read index (`let head = 0; const next = queue[head++]`) or work in whole levels as shown above.

### Post-order: children first, then the node

`longestPath` and `isBalanced` both need **every node's depth**, and a node's depth depends on its children's. So you must handle children before parents. With your own stack, push each node **twice**: once meaning "visit my children first", and once meaning "my children are done, work me out now":

```
stack: [[root, false]]
pop [node, false] → push [node, true], then push [child, false] for each child
pop [node, true]  → all children already have depths, so:
                    depth = 1 + max(children's depths)   (0 if no children)
                    save it in a Map: depths.set(node, depth)
```

After one pass, a `Map` from node to depth holds the answer for **every** node. That's O(n) work and O(n) memory, and nothing is ever computed twice.

> [!WARNING]
> **The O(n²) trap**
>
> The tempting way to write `isBalanced` is "for each node, call `depth()` on each child". But `depth()` walks the whole subtree, and you call it at every level, so the nodes near the bottom get walked again and again. On a long chain that's n + (n−1) + (n−2) + … ≈ n²/2 steps. Compute all the depths **once** (post-order + Map), then just look them up.

## 6. longestPath

Once you have every node's depth, the longest path is a simple walk **down**: start at the root, write down its id, move to the child with the **biggest depth**, and repeat until you reach a leaf.

```
1 (depth 4) → children 2 (2), 3 (1), 4 (3) → pick 4
4 (depth 3) → child 7 (2)                  → pick 7
7 (depth 2) → child 8 (1)                  → pick 8
8 (depth 1) → leaf, stop                   → path [1, 4, 7, 8]
```

**Ties go to the first child.** When scanning the children, only switch to a new best when its depth is **strictly bigger** (`>`), not bigger-or-equal (`>=`). With `>=`, a later child with the same depth would win.

The walk itself is O(height); the depths cost O(n) once. No recursion needed.

## 7. isBalanced

Balanced here means: **at every node, its children's subtree depths differ by at most 1.** A node with 0 or 1 children passes at that node (but its child still has to pass on its own).

```
node 1: children depths 2, 1, 3 → max 3 − min 1 = 2 > 1 → NOT balanced
node 2: children depths 1, 1    → 0                     → fine
```

With the depths Map from the post-order pass, it's one loop over every node: get its children's depths, compare max and min, and **return false as soon as one fails**. There's no need to look further once you've found a failure.

You can even combine both jobs into the post-order pass: as each node's depth is computed, check its children right there and stop early.

> [!WARNING]
> **Watch out**
>
> `Math.max()` with nothing in it is `-Infinity`, and `Math.min()` is `Infinity`. A leaf has no children, so skip nodes with fewer than 2 children before comparing. And as in section 4, don't spread a huge array into them: a node with 150,000 children makes `Math.max(...depths)` overflow the stack. A loop that tracks the lowest and highest depth is always safe.

## 8. Cost summary

| Step | Time | Extra memory | Main tool |
| --- | --- | --- | --- |
| Build (2 passes) | O(n) | O(n) for the Map | `Map` id → node |
| Cycle check | O(n) | O(n) stack | walk from roots, count |
| depth | O(n) | O(widest level) | BFS levels |
| All depths at once | O(n) | O(n) for the depths Map | post-order with your own stack |
| longestPath | O(n) (depths) + O(height) | O(n) | depths Map, then walk down |
| isBalanced | O(n), stops early | O(n) | depths Map, max − min per node |

**n** = number of nodes. **height** = number of nodes on the longest path. O(n) means the time grows in a straight line with the size: 10× the nodes, about 10× the time.

## 9. Checklist against the tests

| Test | What it needs |
| --- | --- |
| single root / empty list | return an **array** of roots; `[]` for no rows |
| nested children in input order | pass 2 pushes children in row order |
| child listed before its parent | two passes (create all, then link) |
| several roots / string ids | collect every `parentId === null` row; use a `Map` |
| missing parent, duplicate, cycle, own parent | throw a real `Error` (not the starter's 'TODO') |
| depth: single node is 1 | count nodes, not edges |
| bonus: 100,000-deep chain | no recursion: BFS or your own stack |
| longestPath tie → first child | switch only on strictly greater (`>`) |
| isBalanced: chain is balanced | nodes with < 2 children pass at that node |
| imbalance deep inside | check **every** node, not just the root |

Run `npm test tree-from-rows` (or `npm run ts` / `npm run cs` / `npm run py`). The worked answer is in `solution.js` / `solution.ts` / `Solution.cs` / `solution.py`, but try first.

## 10. Notes for TypeScript, C# and Python

The snippets above are JavaScript. The ideas carry over directly; here is what changes.

**TypeScript.** The types are in `ts/types.ts`: `Row`, `TreeNode`, and `Id = string | number`. Use `new Map<Id, TreeNode>()`. `map.get(id)` is typed `TreeNode | undefined`, so the compiler makes you handle the missing-parent case, which is exactly the check the tests want. Run `npm run typecheck` to see type errors (the test runner strips types without checking them).

| JavaScript | C# |
| --- | --- |
| `new Map()` | `new Dictionary<string, TreeNode>()` (ids are strings in the C# version) |
| `map.has(id)` before `set` | `nodes.TryAdd(id, node)` returns `false` on a duplicate |
| `map.get(id)` → `undefined` | `nodes.TryGetValue(id, out var parent)`; the indexer `nodes[id]` *throws* `KeyNotFoundException` |
| `throw new Error(...)` | `throw new ArgumentException(...)` (the tests check for this type) |
| array as a stack: `push` / `pop` | `Stack<T>`: `Push` / `Pop` |
| array as a queue (avoid `shift`) | `Queue<T>`: `Enqueue` / `Dequeue` are both O(1); avoid `list.RemoveAt(0)`, which is O(n) like `shift` |
| `Math.max(...arr)` | `list.Max()` (LINQ); it *throws* on an empty list, so guard leaves |

> [!WARNING]
> **A stack overflow in C# is fatal**
>
> In JavaScript a too-deep recursion throws a `RangeError` you could catch. In .NET a stack overflow **kills the whole process**; no `catch` can stop it. The test runner runs the 100,000-deep bonus test in a separate process (on a 1 MB stack, the Windows default) so a crash shows up as one failed test instead of ending the run.

**Python.** The types are in `python/models.py`: `Row(id, parent_id)` and `TreeNode(id, children)`.

| JavaScript | Python |
| --- | --- |
| `new Map()` | a plain `dict`. Unlike a JS object, it keeps key types apart: `1` and `"1"` are different keys |
| `map.get(id)` → `undefined` | `nodes.get(id)` → `None`; `nodes[id]` *raises* `KeyError` (the tests want a `ValueError`) |
| `throw new Error(...)` | `raise ValueError(...)` |
| array as a stack: `push` / `pop` | a `list`: `append` / `pop` |
| array as a queue (avoid `shift`) | `collections.deque`: `append` / `popleft` are O(1); avoid `list.pop(0)`, which is O(n) like `shift` |
| `Math.max(...arr)` | `max(arr)`. No spread limit, but it raises `ValueError` on an empty list: use `max(arr, default=0)` |
| `RangeError: Maximum call stack size exceeded` | `RecursionError` after only about **1,000** nested calls, ten times fewer than Node |

Python's low recursion limit means even a 2,000-deep chain breaks the textbook recursive `depth`. You *can* raise it with `sys.setrecursionlimit`, but that only moves the cliff (and a high enough value crashes the interpreter outright). The iterative walks in sections 5 to 7 are the real fix.
