import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../create-rule.js";

type Options = Record<string, never>;
const defaultOptions: Options = {};

const HOOK_NAME = "useState";
// Modules whose `useState` is subject to this rule.
// When adding a module, add a test case in tests/rules/no-use-state.test.ts.
const REACT_MODULES: ReadonlySet<string> = new Set([
  "react",
  "preact/hooks",
  "preact/compat",
]);
// Name of the UMD global that is treated as React when not imported.
const REACT_GLOBAL = "React";

type FunctionNode =
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression;

const isFunctionNode = (node: TSESTree.Node): node is FunctionNode =>
  node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
  node.type === AST_NODE_TYPES.FunctionDeclaration ||
  node.type === AST_NODE_TYPES.FunctionExpression;

// Nearest enclosing function, or the Program for top-level calls.
const findOwner = (node: TSESTree.Node): TSESTree.Node => {
  const parent = node.parent;
  if (parent === undefined || isFunctionNode(parent)) return parent ?? node;
  return findOwner(parent);
};

const getPropertyName = (
  node: TSESTree.MemberExpression | TSESTree.Property,
): string | null => {
  const key = node.type === AST_NODE_TYPES.Property ? node.key : node.property;
  if (!node.computed && key.type === AST_NODE_TYPES.Identifier) return key.name;
  if (key.type === AST_NODE_TYPES.Literal && typeof key.value === "string")
    return key.value;
  return null;
};

const getImportedName = (specifier: TSESTree.ImportSpecifier): string | null =>
  specifier.imported.type === AST_NODE_TYPES.Identifier
    ? specifier.imported.name
    : typeof specifier.imported.value === "string"
      ? specifier.imported.value
      : null;

const isCallee = (node: TSESTree.Node): boolean =>
  node.parent?.type === AST_NODE_TYPES.CallExpression &&
  node.parent.callee === node;

export default createRule<[Options], "multipleUseState">({
  name: "no-use-state",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow more than one useState per component or hook; model related state as a single tagged union or use useReducer",
    },
    messages: {
      multipleUseState:
        "Only one useState is allowed per component or hook. Merge the state into a single tagged union (one useState or useReducer) so that invalid combinations cannot be represented.",
    },
    schema: [],
  },
  defaultOptions: [defaultOptions],
  create(context) {
    const sourceCode = context.sourceCode;

    // Identifiers that are direct `useState` callees, e.g. `useState(...)`.
    const hookReferences = (
      variable: TSESLint.Scope.Variable,
    ): ReadonlyArray<TSESTree.Node> =>
      variable.references.map((ref) => ref.identifier).filter(isCallee);

    // `React.useState(...)` callees, plus calls through `const { useState } = React`.
    const namespaceReferences = (
      identifiers: ReadonlyArray<TSESTree.Node>,
    ): ReadonlyArray<TSESTree.Node> =>
      identifiers.flatMap((id) => {
        const parent = id.parent;
        if (
          parent?.type === AST_NODE_TYPES.MemberExpression &&
          parent.object === id &&
          getPropertyName(parent) === HOOK_NAME &&
          isCallee(parent)
        )
          return [parent];
        if (
          parent?.type === AST_NODE_TYPES.VariableDeclarator &&
          parent.init === id &&
          parent.id.type === AST_NODE_TYPES.ObjectPattern
        ) {
          const localNames = parent.id.properties.flatMap((p) =>
            p.type === AST_NODE_TYPES.Property &&
            getPropertyName(p) === HOOK_NAME &&
            p.value.type === AST_NODE_TYPES.Identifier
              ? [p.value.name]
              : [],
          );
          return sourceCode
            .getDeclaredVariables(parent)
            .filter((v) => localNames.includes(v.name))
            .flatMap(hookReferences);
        }
        return [];
      });

    const fromImport = (
      node: TSESTree.ImportDeclaration,
    ): ReadonlyArray<TSESTree.Node> =>
      node.specifiers.flatMap((specifier) => {
        const variables = sourceCode.getDeclaredVariables(specifier);
        switch (specifier.type) {
          case AST_NODE_TYPES.ImportSpecifier:
            return getImportedName(specifier) === HOOK_NAME
              ? variables.flatMap(hookReferences)
              : [];
          case AST_NODE_TYPES.ImportDefaultSpecifier:
          case AST_NODE_TYPES.ImportNamespaceSpecifier:
            return namespaceReferences(
              variables.flatMap((v) => v.references.map((r) => r.identifier)),
            );
          default: {
            const exhaustive: never = specifier;
            return exhaustive;
          }
        }
      });

    return {
      "Program:exit"(program: TSESTree.Program): void {
        const imported = program.body.flatMap((statement) =>
          statement.type === AST_NODE_TYPES.ImportDeclaration &&
          REACT_MODULES.has(statement.source.value)
            ? fromImport(statement)
            : [],
        );
        const global = namespaceReferences(
          sourceCode
            .getScope(program)
            .through.filter((ref) => ref.identifier.name === REACT_GLOBAL)
            .map((ref) => ref.identifier),
        );
        const calls = [...imported, ...global]
          .map((callee) => ({ callee, owner: findOwner(callee) }))
          .sort((a, b) => a.callee.range[0] - b.callee.range[0]);

        // Report every call after the first one in the same owner
        calls
          .filter(({ owner }, i) =>
            calls.slice(0, i).some((prev) => prev.owner === owner),
          )
          .forEach(({ callee }) => {
            context.report({
              node: callee.parent ?? callee,
              messageId: "multipleUseState",
            });
          });
      },
    };
  },
});
