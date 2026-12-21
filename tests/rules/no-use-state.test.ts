import { RuleTester } from "@typescript-eslint/rule-tester";
import rule from "../../src/rules/no-use-state";

const ruleTester = new RuleTester({
  languageOptions: {
    parser: require("@typescript-eslint/parser"),
    parserOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      ecmaFeatures: { jsx: true },
    },
  },
});

const multiple = { messageId: "multipleUseState" } as const;

ruleTester.run("no-use-state", rule, {
  valid: [
    // A single useState per component is allowed
    {
      code: `import { useState } from "react";
function C() { const [s, setS] = useState(0); return s; }`,
    },
    // Each component/hook is counted separately
    {
      code: `import { useState } from "react";
function A() { const [a] = useState(0); return a; }
function B() { const [b] = useState(0); return b; }`,
    },
    // Nested function is counted separately from the outer one
    {
      code: `import { useState } from "react";
function useOuter() {
  const [a] = useState(0);
  function useInner() { const [b] = useState(0); return b; }
  return [a, useInner];
}`,
    },
    // useReducer is not counted
    {
      code: `import { useState, useReducer } from "react";
const C = () => { const [s] = useState(0); const [t] = useReducer(r, 0); const [u] = useReducer(r, 0); return [s, t, u]; };`,
    },
    // useState not from React is ignored
    {
      code: `import { useState } from "./my-state";
function C() { useState(0); useState(1); }`,
    },
    // Shadowed local binding is ignored
    {
      code: `import { useState } from "react";
function C(useState: (x: number) => void) { useState(0); useState(1); }`,
    },
    // Single member-call form is allowed
    {
      code: `import * as React from "react";
function C() { const [s] = React.useState(0); return s; }`,
    },
    // Other members of React are ignored
    {
      code: `import React from "react";
function C() { React.useMemo(f, []); React.useMemo(g, []); }`,
    },
  ],
  invalid: [
    // Second useState in the same component is reported
    {
      code: `import { useState } from "react";
function C() {
  const [a] = useState(0);
  const [b] = useState(0);
  return [a, b];
}`,
      errors: [{ ...multiple, line: 4 }],
    },
    // Every useState from the second onward is reported
    {
      code: `import { useState } from "react";
const C = () => {
  const [a] = useState(0);
  const [b] = useState(0);
  const [c] = useState(0);
  return [a, b, c];
};`,
      errors: [
        { ...multiple, line: 4 },
        { ...multiple, line: 5 },
      ],
    },
    // Aliased import
    {
      code: `import { useState as useS } from "react";
function C() { useS(0); useS(1); }`,
      errors: [multiple],
    },
    // Namespace import
    {
      code: `import * as React from "react";
function C() { React.useState(0); React.useState(1); }`,
      errors: [multiple],
    },
    // Default import with computed string key
    {
      code: `import React from "react";
function C() { React.useState(0); React["useState"](1); }`,
      errors: [multiple],
    },
    // Destructured from React
    {
      code: `import React from "react";
const { useState } = React;
function C() { useState(0); useState(1); }`,
      errors: [multiple],
    },
    // Global React without import
    {
      code: `function C() { React.useState(0); React.useState(1); }`,
      errors: [multiple],
    },
    // Mixed forms are counted together
    {
      code: `import React, { useState } from "react";
function C() { useState(0); React.useState(1); }`,
      errors: [multiple],
    },
    // preact/hooks
    {
      code: `import { useState } from "preact/hooks";
function C() { useState(0); useState(1); }`,
      errors: [multiple],
    },
    // Calls inside a nested callback are counted for the nearest function only
    {
      code: `import { useState } from "react";
function C() {
  useState(0);
  const f = () => { useState(1); useState(2); };
}`,
      errors: [{ ...multiple, line: 4 }],
    },
  ],
});
