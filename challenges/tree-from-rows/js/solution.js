// Reference solution. Try the exercise first!

export function buildTree(rows) {
  const nodes = new Map();
  for (const { id } of rows) {
    if (nodes.has(id)) throw new Error(`duplicate id ${id}`);
    nodes.set(id, { id, children: [] });
  }

  const roots = [];
  for (const { id, parentId } of rows) {
    if (parentId === null || parentId === undefined) {
      roots.push(nodes.get(id));
      continue;
    }
    const parent = nodes.get(parentId);
    if (!parent) throw new Error(`id ${id}: parent ${parentId} not found`);
    parent.children.push(nodes.get(id));
  }

  // Every node reachable from a root is fine. Anything left over is in a cycle.
  let seen = 0;
  const stack = [...roots];
  while (stack.length) {
    const node = stack.pop();
    seen++;
    for (const c of node.children) stack.push(c); // not push(...children): see GUIDE.md section 4
  }
  if (seen !== nodes.size) throw new Error('cycle detected');

  return roots;
}

// Iterative (breadth-first, level by level) so deep chains can't overflow the stack.
export function depth(node) {
  let level = [node];
  let d = 0;
  while (level.length) {
    d++;
    level = level.flatMap((n) => n.children);
  }
  return d;
}

// Post-order without recursion: compute each node's depth after its children.
function depthsByNode(root) {
  const depths = new Map();
  const stack = [[root, false]];
  while (stack.length) {
    const [node, childrenDone] = stack.pop();
    if (childrenDone) {
      let deepest = 0;
      for (const c of node.children) deepest = Math.max(deepest, depths.get(c));
      depths.set(node, 1 + deepest);
    } else {
      stack.push([node, true]);
      for (const c of node.children) stack.push([c, false]);
    }
  }
  return depths;
}

export function longestPath(root) {
  const depths = depthsByNode(root);
  const path = [];
  let node = root;
  while (node) {
    path.push(node.id);
    let best = null;
    for (const c of node.children) {
      if (!best || depths.get(c) > depths.get(best)) best = c; // > keeps the first on ties
    }
    node = best;
  }
  return path;
}

export function isBalanced(root) {
  const depths = depthsByNode(root);
  for (const node of depths.keys()) {
    if (node.children.length < 2) continue;
    // A loop, not Math.max(...ds): spreading a huge array overflows the call stack.
    let lo = Infinity;
    let hi = 0;
    for (const c of node.children) {
      const d = depths.get(c);
      if (d < lo) lo = d;
      if (d > hi) hi = d;
    }
    if (hi - lo > 1) return false;
  }
  return true;
}
