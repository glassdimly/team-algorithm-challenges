export type Id = string | number;

/** One flat input row: who I am, and who my parent is (null for a root). */
export interface Row {
  id: Id;
  parentId: Id | null;
}

/** One node of the built tree. */
export interface TreeNode {
  id: Id;
  children: TreeNode[];
}
