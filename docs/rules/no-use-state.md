# no-use-state

Allow at most one `useState` per component or hook.

## Rule Details

Multiple `useState` calls in one component make each piece of state independently updatable, so invalid combinations (e.g. `loading === true` with `data !== null`) become representable and must be kept consistent by hand. This rule forces related state into a single tagged union held by one `useState`, or into `useReducer`.

The rule counts calls per nearest enclosing function and reports every `useState` call from the second one onward.

Detected forms (from `react`, `preact/hooks`, `preact/compat`):

- `import { useState } from "react"` (including aliased imports)
- `React.useState(...)` / `React["useState"](...)` via default or namespace import
- `const { useState } = React`
- Global `React` that is not imported

Not counted:

- `useReducer`
- `useState` imported from other modules
- Local bindings that shadow the import

Known limitations: state split across custom hooks (`useA()` and `useB()` in one component) and passing `useState` as a value (e.g. `const useS = useState`) are not tracked.

## Examples

### Incorrect

```typescript
import { useState } from "react";

function C() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Data | null>(null);
}
```

### Correct

```typescript
import { useState } from "react";

type State =
  | { readonly kind: "idle" }
  | { readonly kind: "loading" }
  | { readonly kind: "loaded"; readonly data: Data };

function C() {
  const [state, setState] = useState<State>({ kind: "idle" });
}
```

```typescript
import { useReducer } from "react";

function C() {
  const [state, dispatch] = useReducer(reducer, { kind: "idle" });
}
```

## When Not To Use It

If your project does not use React, or prefers many independent pieces of local state.
