import type { TreeNode, TreeParentNode } from "../../tree.types";
import { DfsTreeSearch } from "../dfs-tree-search";

describe("TreeSearch", () => {
  type CustomValue =
    | { type: "folder"; size?: never }
    | { type: "file"; size: number };

  const treeNodes: TreeNode<CustomValue>[] = [
    {
      id: "file1.ts",
      parentId: null,
      value: {
        size: 10,
        type: "file",
      },
      children: [],
    },
    {
      id: "file2.ts",
      parentId: null,
      value: {
        size: 20,
        type: "file",
      },
      children: [],
    },
    {
      id: "folder1",
      parentId: null,
      value: {
        type: "folder",
      },
      children: [
        {
          id: "folder1/file1.ts",
          parentId: "folder1",
          value: {
            size: 30,
            type: "file",
          },
          children: [],
        },
      ],
    },
    {
      id: "folder2",
      parentId: null,
      value: {
        type: "folder",
      },
      children: [
        {
          id: "folder2/file1.ts",
          parentId: "folder2",
          value: {
            size: 40,
            type: "file",
          },
          children: [],
        },
        {
          id: "folder2/subfolder1",
          parentId: "folder2",
          value: {
            type: "folder",
          },
          children: [
            {
              id: "folder2/subfolder1/file1.ts",
              parentId: "folder2/subfolder1",
              value: {
                size: 50,
                type: "file",
              },
              children: [],
            },
          ],
        },
      ],
    },
    {
      id: "folder3",
      parentId: null,
      value: {
        type: "folder",
      },
      children: [],
    },
  ];

  describe("findOne", () => {
    const search = new DfsTreeSearch<CustomValue | undefined>(treeNodes);

    it.each([false, true])(
      "should finish a miss after a cycle is added (reverse: %s)",
      (reverse) => {
        const root: TreeNode = { id: "root", parentId: null, children: [] };
        const child: TreeParentNode = {
          id: "child",
          parentId: "root",
          children: [],
        };
        root.children.push(child);
        const liveSearch = new DfsTreeSearch([root]);
        child.children.push(root);

        let visits = 0;
        const result = liveSearch.findOne(
          () => {
            visits++;
            // Fail rather than hang the test runner
            if (visits > 100_000) {
              throw new Error("Endless search");
            }
            return false;
          },
          { includeChildren: true, reverse }
        );

        expect(result).toBeUndefined();
        expect(liveSearch.findOne("child", { includeChildren: true })).toBe(
          child
        );
      }
    );

    it.each([false, true])(
      "should find the last node of a large tree (reverse: %s)",
      (reverse) => {
        const children: TreeNode[] = [];
        for (let i = 0; i < 200; i++) {
          const leaves: TreeNode[] = [];
          for (let j = 0; j < 100; j++) {
            leaves.push({ id: `${i}/${j}`, parentId: `${i}`, children: [] });
          }
          children.push({ id: `${i}`, parentId: "root", children: leaves });
        }
        const largeSearch = new DfsTreeSearch<undefined>([
          { id: "root", parentId: null, children },
        ]);
        const id = reverse ? "0/0" : "199/99";

        expect(largeSearch.findOne(id, { reverse })?.id).toBe(id);
        expect(
          largeSearch.findOne("missing", { includeChildren: true, reverse })
        ).toBeUndefined();
      }
    );

    describe("when giving a, id", () => {
      it("should return the matching node by id", () => {
        const result = search.findOne("folder2/subfolder1/file1.ts");

        expect(result).toStrictEqual({
          id: "folder2/subfolder1/file1.ts",
          parentId: "folder2/subfolder1",
          value: {
            size: 50,
            type: "file",
          },
        });
      });
    });

    it("should return the first matching node for a tuple condition", () => {
      const result = search.findOne(["parentId", "===", "folder2"]);

      expect(result?.id).toBe("folder2/file1.ts");
    });

    describe("when giving a search function", () => {
      it("should return the matching node by id", () => {
        const result = search.findOne(
          (treeNode) => treeNode.id === "folder2/subfolder1/file1.ts"
        );

        expect(result).toStrictEqual({
          id: "folder2/subfolder1/file1.ts",
          parentId: "folder2/subfolder1",
          value: {
            size: 50,
            type: "file",
          },
        });
      });

      it("should return the matching node by value", () => {
        const result = search.findOne(
          (treeNode) => treeNode.value?.size === 50
        );

        expect(result).toStrictEqual({
          id: "folder2/subfolder1/file1.ts",
          parentId: "folder2/subfolder1",
          value: {
            size: 50,
            type: "file",
          },
        });
      });

      describe("when using reverse traversal order", () => {
        it("should return the last matching node", () => {
          const result = search.findOne(
            (treeNode) => {
              const size = treeNode.value?.size ?? 0;
              return size > 30 && size < 80;
            },
            {
              reverse: true,
            }
          );

          expect(result).toStrictEqual({
            id: "folder2/subfolder1/file1.ts",
            parentId: "folder2/subfolder1",
            value: {
              size: 50,
              type: "file",
            },
          });
        });
      });

      describe("when using reverse mode", () => {
        it("should return the first matching node", () => {
          const result = search.findOne(
            (treeNode) => {
              const size = treeNode.value?.size ?? 0;
              return size > 30 && size < 80;
            },
            {
              reverse: false,
            }
          );

          expect(result).toStrictEqual({
            id: "folder2/file1.ts",
            parentId: "folder2",
            value: {
              size: 40,
              type: "file",
            },
          });
        });
      });
    });

    describe("when searching by node id", () => {
      describe("when includeChildren is false or undefined", () => {
        it.each([false, undefined] as const)(
          "should return the node without children",
          (includeChildren) => {
            // @ts-expect-error for testing purposes allow to pass includeChildren as undefined
            const result = search.findOne("folder2/subfolder1/file1.ts", {
              includeChildren,
            });

            expect(result).toStrictEqual({
              id: "folder2/subfolder1/file1.ts",
              parentId: "folder2/subfolder1",
              value: {
                size: 50,
                type: "file",
              },
            });
          }
        );
      });

      describe("when `includeChildren` is true", () => {
        it("should return the node with children", () => {
          const result = search.findOne("folder2/subfolder1", {
            includeChildren: true,
          });

          expect(result).toStrictEqual({
            id: "folder2/subfolder1",
            parentId: "folder2",
            value: {
              type: "folder",
            },
            children: [
              {
                id: "folder2/subfolder1/file1.ts",
                parentId: "folder2/subfolder1",
                value: {
                  size: 50,
                  type: "file",
                },
                children: [],
              },
            ],
          });
        });
      });
    });
  });
});
