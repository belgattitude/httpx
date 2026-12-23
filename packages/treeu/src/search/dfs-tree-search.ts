import type { TreeNode, TreeNodeValue } from "../tree.types";

type TreeSearchFindParams = {
  includeChildren?: boolean;
  reverse?: boolean;
};

type NativeNodeSearchKeys = [
  key: "id" | "parentId",
  equality: "===",
  value: string,
];

type TreeNodeOptionalChildren<
  TValue extends TreeNodeValue | undefined,
  TKey extends string | number = string,
> = TreeNode<TValue, TKey> & {
  children?: TreeNode<TValue, TKey>;
};

/**
 * Depth-First Search (DFS) algorithm for tree structures. It uses a stack rather
 * than recursion in order to support deeply nested trees without call-stack overflows.
 * It is well suited for exploring a branch of a data structure in depth and
 * usually preferred when memory usage is a concern or when the data
 * structure has many nodes with few levels.
 *
 * @see https://hackernoon.com/a-beginners-guide-to-bfs-and-dfs-in-javascript
 */
export class DfsTreeSearch<
  TValue extends TreeNodeValue | undefined,
  TKey extends string | number = string,
> {
  private readonly treeNodes: TreeNode<TValue, TKey>[];

  constructor(treeNodes: TreeNode<TValue, TKey>[]) {
    this.treeNodes = treeNodes;
  }

  /**
   * Find first matching node in the tree. The `reverse` parameter can be used
   * to traverse the tree in reverse order. The search ends even if the tree has
   * a cycle.
   */
  findOne = (
    idOrConditionOrFn:
      | TKey
      | NativeNodeSearchKeys
      | ((treeNode: TreeNode<TValue, TKey>) => boolean),
    params?: TreeSearchFindParams
  ): TreeNodeOptionalChildren<TValue, TKey> | undefined => {
    const { includeChildren = false, reverse = false } = { ...params };
    if (!Array.isArray(this.treeNodes) || this.treeNodes.length === 0) {
      return undefined;
    }
    let visits = 0;
    const visited = new Set();

    for (const treeNode of this.treeNodes) {
      const stack = [treeNode] as TreeNodeOptionalChildren<TValue, TKey>[];
      // Moving an index rather than using shift(), slow on large arrays
      let index = 0;
      while (stack.length > index) {
        const node = (
          reverse ? stack.pop() : stack[index++]
        ) as TreeNodeOptionalChildren<TValue, TKey>;
        // Remembering the nodes makes the search almost twice slower: only done
        // after many visits, which is enough to end when there's a cycle.
        // The size is unchanged when the node was already there.
        if (++visits > 10_000 && visited.size === visited.add(node).size) {
          continue;
        }

        let isFound: boolean;
        if (typeof idOrConditionOrFn === "function") {
          isFound = idOrConditionOrFn(node);
        } else if (Array.isArray(idOrConditionOrFn)) {
          isFound =
            idOrConditionOrFn[0] in node &&
            node[idOrConditionOrFn[0]] === idOrConditionOrFn[2];
        } else {
          isFound = node.id === idOrConditionOrFn;
        }
        if (isFound) {
          if (includeChildren) {
            return node;
          }
          const { children: _children, ...rest } = node;
          return rest as TreeNodeOptionalChildren<TValue, TKey>;
        }
        if (node.children !== undefined) {
          stack.push(
            ...(node.children as unknown as TreeNodeOptionalChildren<
              TValue,
              TKey
            >[])
          );
        }
      }
    }
    return includeChildren
      ? undefined
      : ({} as TreeNodeOptionalChildren<TValue, TKey>);
  };
}
