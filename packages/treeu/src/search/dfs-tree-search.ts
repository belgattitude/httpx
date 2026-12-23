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
   * to traverse the tree in reverse order. Each node object is visited at most
   * once per search.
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
    let result;
    const visited = new Set<TreeNode<TValue, TKey>>();

    for (const treeNode of this.treeNodes) {
      const stack = [treeNode] as TreeNodeOptionalChildren<TValue, TKey>[];
      while (stack.length > 0) {
        const node = reverse ? stack.pop() : stack.shift();
        if (node === undefined) {
          break;
        }
        if (visited.has(node)) {
          continue;
        }
        visited.add(node);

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
          result = node;
          break;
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
      if (result) {
        break;
      }
    }
    if (includeChildren === true) {
      return result;
    }
    const { children: _children, ...rest } = result ?? {};
    return rest as TreeNodeOptionalChildren<TValue, TKey>;
  };
}
