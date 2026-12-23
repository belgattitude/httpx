import type { TreeNode, TreeNodeValue } from "../tree.types";
import type { TreeMapperResult } from "./mapper.types";

type FlatTreeWsParams = {
  separator: string;
};

type FlatTreeWsUniqueKey = string;

export type FlatTreeWsMap<
  TValue extends TreeNodeValue | undefined,
  TKey extends FlatTreeWsUniqueKey = string,
> = Map<TKey, TValue>;

export type FlatTreeWsRecord<
  TValue extends TreeNodeValue | undefined,
  TKey extends FlatTreeWsUniqueKey = string,
> = Record<TKey, TValue>;

export type FlatTreeWs<
  TValue extends TreeNodeValue | undefined,
  TKey extends FlatTreeWsUniqueKey = string,
> = FlatTreeWsMap<TValue, TKey> | FlatTreeWsRecord<TValue, TKey>;

const sym = Symbol("@@result");
/*
type CollectorContext<
  TValue extends TreeNodeValue | undefined = undefined,
  TKey extends string = string,
> = Record<'result', TreeNode<TValue, TKey>[]> & Record<string, unknown>;
*/

interface CollectorContext<
  TValue extends TreeNodeValue | undefined = undefined,
  TKey extends string = string,
> {
  [sym]: TreeNode<TValue, TKey>[];
  [key: string]: unknown;
}
export const flatTreeWsMapperErrors = {
  toTreeNodes: {
    parsedErrorMsg: `Can't convert the flat tree to tree nodes`,
    issues: {
      ARG_NOT_ARRAY: "Invalid argument: not an array (FlatTreeWs)",
      ARG_NOT_OBJECT_ARRAY:
        "Invalid argument: not an array of objects (FlatTreeWs)",
      NON_STRING_KEY: "Non-string key",
      EMPTY_KEY: "Empty key given",
      SPLIT_EMPTY_KEY: "Split an empty key",
    },
  },
  fromTreeNodes: {
    parsedErrorMsg: `Can't convert the tree to tree nodes to flat with separator`,
    issues: {
      DUPLICATE_KEY: "Duplicate unique id",
      INVALID_KEY: "Invalid key found",
    },
  },
} as const;

export class FlatTreeWsMapper<
  TValue extends TreeNodeValue,
  TKey extends string = string,
> {
  toTreeNodes = (
    data: FlatTreeWs<TValue, TKey>,
    params: FlatTreeWsParams
  ): TreeMapperResult<TValue, TKey> => {
    const { separator } = params;

    const collector: CollectorContext<TValue, TKey> = { [sym]: [] };

    const d = data instanceof Map ? data : new Map(Object.entries(data));

    try {
      for (const [key, value] of d) {
        const trimmedKey = key.trim() as TKey;
        if (trimmedKey.length === 0) {
          throw new Error(flatTreeWsMapperErrors.toTreeNodes.issues.EMPTY_KEY);
        }

        let context: CollectorContext<TValue, TKey> = collector;
        const splitted = trimmedKey.split(separator);
        // All nodes created for this key use the same parent ID.
        const parentId =
          splitted.length > 1
            ? (splitted.slice(0, -1).join(separator) as TKey)
            : null;
        for (const name of splitted) {
          if (name.trim().length === 0) {
            throw new Error(
              flatTreeWsMapperErrors.toTreeNodes.issues.SPLIT_EMPTY_KEY
            );
          }
          if (!Object.hasOwn(context, name)) {
            Object.defineProperty(context, name, {
              value: { [sym]: [] },
              writable: false,
            });

            const children = (context[name] as CollectorContext<TValue, TKey>)[
              sym
            ];
            const node: TreeNode<TValue, TKey> = {
              id: trimmedKey,
              parentId,
              children,
            };
            if (value !== undefined) {
              node.value = value as TValue;
            }
            if (!Array.isArray(context[sym])) {
              throw new TypeError(JSON.stringify(node));
            }
            context[sym].push(node);
          }
          context = context[name] as CollectorContext<TValue, TKey>;
        }
      }
    } catch (error) {
      return {
        success: false,
        message: flatTreeWsMapperErrors.toTreeNodes.parsedErrorMsg,
        issues: [{ message: (error as Error).message }],
      };
    }
    return {
      success: true,
      treeNodes: collector[sym],
    };
  };

  /**
   * @throws Error
   */
  toTreeNodesOrThrow = (
    data: FlatTreeWs<TValue, TKey>,
    params: FlatTreeWsParams
  ): TreeNode<TValue, TKey>[] => {
    const result = this.toTreeNodes(data, params);
    if (!result.success) {
      const { message, issues } = result;
      const errors =
        issues.length > 0
          ? issues.map((issue) => issue.message).join(", ")
          : null;
      throw new Error(`${message} (${errors})`);
    }
    return result.treeNodes;
  };

  /**
   * Will convert a tree of nodes to a flat tree.
   * @throws Error if an ID is invalid or repeated, i.e. when the tree has a cycle.
   */
  fromTreeNodesOrThrow = <TId extends string = string>(
    treeNodes: TreeNode<TValue, TId>[],
    _params: {
      method: "breadth-first"; // | 'depth-first';
    }
  ): FlatTreeWsMap<TValue, TKey> => {
    const queue: TreeNode<TValue, TId>[] = [];
    const map: FlatTreeWsMap<TValue, TKey> = new Map();
    const { parsedErrorMsg, issues } = flatTreeWsMapperErrors.fromTreeNodes;
    // Ids are checked before visiting the children, otherwise a cycle never ends
    const enqueue = (node: TreeNode<TValue, TId>) => {
      const key = node.id as unknown as TKey;
      if (typeof key !== "string" && typeof key !== "number") {
        throw new TypeError(
          `${parsedErrorMsg} (${issues.INVALID_KEY}: '${String(key)}')`
        );
      }
      if (map.has(key)) {
        throw new Error(
          `${parsedErrorMsg} (${issues.DUPLICATE_KEY}: '${key}' of type ${typeof key}')`
        );
      }
      map.set(key, node.value as TValue);
      queue.push(node);
    };

    for (const node of treeNodes) {
      enqueue(node);
    }
    for (const node of queue) {
      for (const child of node.children ?? []) {
        enqueue(child);
      }
    }
    return map;
  };
}
