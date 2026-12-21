# @luma-dev/eslint-plugin-luma-ts

[![codecov](https://codecov.io/github/luma-dev/eslint-plugin-luma-ts/graph/badge.svg?token=sfW27O2rND)](https://codecov.io/github/luma-dev/eslint-plugin-luma-ts)

ESLint plugin for TypeScript with custom linting rules.

## Installation

```bash
npm install --save-dev @luma-dev/eslint-plugin-luma-ts
```

## Usage

Add to your ESLint configuration:

```javascript
import lumaTsPlugin from "@luma-dev/eslint-plugin-luma-ts";

export default [
  {
    plugins: {
      "luma-ts": lumaTsPlugin,
    },
    rules: {
      "luma-ts/require-satisfies-in-tls": "error",
      "luma-ts/no-as-unknown-as": "error",
      "luma-ts/no-explicit-return-is": "error",
      "luma-ts/prefer-immutable": "error",
      "luma-ts/no-date": "error",
      "luma-ts/no-string": "error",
      "luma-ts/no-ts-private": "error",
      "luma-ts/require-object-freeze": "error",
      "luma-ts/no-if-without-else": "error",
    },
  },
];
```

Or use the recommended configuration:

```javascript
import lumaTsPlugin from "@luma-dev/eslint-plugin-luma-ts";

export default [lumaTsPlugin.configs.recommended];
```

## Rules

### `require-satisfies-in-tls`

Requires satisfies in Template-Literal-Strings.

Template literal expressions must use the `satisfies` operator with allowed types.

**Valid:**

```typescript
`Hello ${name satisfies string}`;
`Count: ${count satisfies number}`;
`BigInt: ${value satisfies bigint}`;
```

**Invalid:**

```typescript
`Hello ${name}`; // Missing satisfies
`Count: ${count}`; // Missing satisfies
```

**Options:**

- `types`: Array of allowed type names (default: `['string', 'number', 'bigint']`)

**Example configuration:**

```javascript
{
  'luma-ts/require-satisfies-in-tls': ['error', { types: ['string', 'CustomType'] }]
}
```

### `no-as-unknown-as`

Disallows the `as unknown as T` form of type casting and suggests using parse or type-guard functions instead.

This rule helps maintain type safety by preventing dangerous double type assertions that bypass TypeScript's type checking.

**Valid:**

```typescript
// Using type guards
function isString(value: unknown): value is string {
  return typeof value === "string";
}
if (isString(value)) {
  console.log(value); // value is safely typed as string
}

// Using parse functions
function parseUser(data: unknown): User {
  // validate and parse data
  return parsedUser;
}
const user = parseUser(data);

// Single type assertion (still allowed, though not recommended)
const value = data as string;
```

**Invalid:**

```typescript
const value = data as unknown as string; // Double assertion bypasses type safety
const user = response as unknown as User; // Dangerous pattern
const items = data as unknown as string[]; // Should use proper validation
```

This rule has no configuration options.

**Example configuration:**

```javascript
{
  'luma-ts/no-as-unknown-as': 'error'
}
```

### `no-explicit-return-is`

Disallows explicit type predicate return types in function declarations and encourages TypeScript inference or alternative patterns.

This rule helps maintain cleaner code by preventing explicit type predicate declarations in return types. Type predicates can still be used through type annotations on variables or with the `satisfies` operator.

**Valid:**

```typescript
// Let TypeScript infer the return type
const f = (a: string) => a === "b";

// Using satisfies operator
const f = ((a: string) => a === "b") satisfies (a: string) => a is "b";

// Type annotation on variable declaration
const f: (a: string) => a is "b" = (a: string) => a === "b";

// Regular boolean return type
function isString(value: unknown): boolean {
  return typeof value === "string";
}
```

**Invalid:**

```typescript
// Explicit type predicate in arrow function
const f = (a: string): a is "b" => a === "b";

// Explicit type predicate in function declaration
function isString(value: unknown): value is string {
  return typeof value === "string";
}

// Explicit type predicate in function expression
const isNumber = function (value: unknown): value is number {
  return typeof value === "number";
};
```

This rule has no configuration options.

**Example configuration:**

```javascript
{
  'luma-ts/no-explicit-return-is': 'error'
}
```

### `prefer-immutable`

Encourages the use of immutable patterns by recommending `readonly` modifiers and immutable array/object types.

This rule helps maintain immutability in TypeScript code by suggesting the use of `readonly` for properties and recommending `ReadonlyArray<T>` or `readonly T[]` over mutable array types.

**Valid:**

```typescript
// Using readonly for object properties
interface User {
  readonly id: string;
  readonly name: string;
}

// Using ReadonlyArray
function processItems(items: ReadonlyArray<string>) {
  // items cannot be mutated
}

// Using readonly array syntax
function processNumbers(numbers: readonly number[]) {
  // numbers cannot be mutated
}

// Const assertions for literal values
const config = {
  host: "localhost",
  port: 3000,
} as const;
```

**Invalid:**

```typescript
// Mutable object properties
interface User {
  id: string; // Should be readonly
  name: string; // Should be readonly
}

// Mutable array parameters
function processItems(items: string[]) {
  // Should use readonly array type
}
```

This rule has no configuration options.

**Example configuration:**

```javascript
{
  'luma-ts/prefer-immutable': 'error'
}
```

### `no-date`

Disallows the usage of the legacy `Date` object and suggests using the modern Temporal API instead.

This rule helps maintain better date/time handling by encouraging the adoption of the Temporal API, which provides improved precision, time zone support, and a more intuitive API.

**Valid:**

```typescript
// Using Temporal API
const now = Temporal.Now.instant();
const plainNow = Temporal.Now.plainDateTime();
const date = Temporal.Instant.from("2023-12-25T00:00:00Z");
const timestamp = Temporal.Instant.fromEpochMilliseconds(1234567890);

// Getting current time
const currentTime = Temporal.Now.instant().epochMilliseconds;

// Type annotations
let birthday: Temporal.PlainDate;
function formatDate(date: Temporal.ZonedDateTime): string {}
```

**Invalid:**

```typescript
// Constructor usage
const now = new Date();
const date = new Date("2023-12-25");
const timestamp = new Date(1234567890);

// Static methods
const currentTime = Date.now();
const parsed = Date.parse("2023-12-25");

// Type annotations
let birthday: Date;
function formatDate(date: Date): string {}

// instanceof checks
if (value instanceof Date) {
}
```

This rule provides automatic fixes for common Date usage patterns, such as:

- `new Date()` → `Temporal.Now.plainDateTime()` or `Temporal.Now.instant()`
- `Date.now()` → `Temporal.Now.instant().epochMilliseconds`
- `Date.parse()` → `Temporal.Instant.from()`

This rule has no configuration options.

**Example configuration:**

```javascript
{
  'luma-ts/no-date': 'error'
}
```

### `no-string`

Disallows `String()` and `new String()` for type conversion and suggests using `.toString()` or template literals instead.

`String()` hides the conversion intent and can silently convert `null`/`undefined` to `"null"`/`"undefined"`. Using `.toString()` makes the conversion explicit and fails loudly on `null`/`undefined`, encouraging proper handling.

**Valid:**

```typescript
// Use .toString()
const s = value.toString();
const n = (42).toString();

// Use template literals
const s = `${value}`;

// String static methods are fine
const ch = String.fromCharCode(65);
const raw = String.raw`hello\nworld`;
```

**Invalid:**

```typescript
const s = String(value);
const n = String(42);
const wrapped = new String(value);
```

This rule has no configuration options.

**Example configuration:**

```javascript
{
  'luma-ts/no-string': 'error'
}
```

### `no-ts-private`

Disallows TypeScript's `private` modifier and suggests using ECMAScript `#` private fields instead.

TypeScript's `private` keyword is compile-time only — after transpilation the field is publicly accessible at runtime. ECMAScript `#` private fields are enforced by the engine at runtime.

**Valid:**

```typescript
class Foo {
  #bar = 1;
  #baz() {}
  get #qux() {
    return 1;
  }
}

// private constructor is allowed (#constructor is not valid syntax)
class Singleton {
  private constructor() {}
}
```

**Invalid:**

```typescript
class Foo {
  private bar = 1; // Use #bar
  private baz() {} // Use #baz
  private get qux() {
    return 1;
  } // Use get #qux
  constructor(private x: number) {} // Declare #x and assign manually
}
```

This rule has no configuration options.

**Example configuration:**

```javascript
{
  'luma-ts/no-ts-private': 'error'
}
```

### `no-type-assertion-allow-xstate`

Disallows type assertions except `as const` and XState's `{} as T` type placeholders. Based on `@typescript-eslint/consistent-type-assertions` with `assertionStyle: "never"`.

Not included in `recommended`.

**Valid:**

```typescript
const a = [1, 2] as const;
setup({ types: { context: {} as Ctx, events: {} as Ev } });
createMachine({ types: {} as { context: Ctx } });
createMachine({ schema: { context: {} as Ctx }, tsTypes: {} as Typegen0 });
```

**Invalid:**

```typescript
const a = b as string;
const c = <string>d;
setup({ types: { context: ctx as Ctx } });
const e = { foo: {} as Foo };
```

By default, the config object must be passed directly to `setup` / `createMachine` / `createStore` (`name(...)` or `obj.name(...)`). Options:

- `callees` (`string[]`, default `["setup", "createMachine", "createStore"]`): allowed callee names. Replaces the default list.
- `allowOutsideCall` (`boolean`, default `false`): skip the callee check.

See [docs](docs/rules/no-type-assertion-allow-xstate.md) for details.

**Example configuration:**

```javascript
{
  'luma-ts/no-type-assertion-allow-xstate': 'error'
}
```

### `require-object-freeze`

Requires new objects and arrays to be wrapped with `Object.freeze`. `readonly` and `as const` are not enforced at runtime.

Checked: object / array literals, `Object.fromEntries` / `assign` / `create` / `groupBy` / `keys` / `values` / `entries`, `Array.from` / `of`. Spread, destructuring and `for...of` sources are allowed since they are never exposed.

**Valid:**

```typescript
const a = Object.freeze({ b: 1 });
const c = Object.freeze({ d: Object.freeze([1, 2]) });
const f = Object.freeze(Object.fromEntries(entries));
const g = Object.freeze(Array.from(xs));
const [h, i] = [1, 2];
```

**Invalid:**

```typescript
const a = { b: 1 };
const c = Object.freeze({ d: [1, 2] }); // nested literal is not frozen
const f = Object.fromEntries(entries);
const g = [1, 2] as const;
```

Each report has a suggestion that wraps the expression with `Object.freeze(...)`. Options:

- `allowCallArguments` (`boolean`, default `false`): allow object / array literals passed directly as call / `new` arguments, including literals nested in them.

See [docs](docs/rules/require-object-freeze.md) for details.

**Example configuration:**

```javascript
{
  'luma-ts/require-object-freeze': ['error', { allowCallArguments: true }]
}
```

### `no-if-without-else`

Disallows `if` without `else` unless the `if` branch always ends with `return` or `throw` (guard clause). `break` / `continue` do not count.

**Valid:**

```typescript
if (a) {
  f();
} else {
  g();
}
if (a) return;
if (b) {
  f();
  throw new Error();
}
```

**Invalid:**

```typescript
if (a) {
  f();
}
if (a) {
  f();
} else if (b) {
  g();
}
```

This rule has no configuration options.

See [docs](docs/rules/no-if-without-else.md) for details.

**Example configuration:**

```javascript
{
  'luma-ts/no-if-without-else': 'error'
}
```

### `no-use-state`

Allows at most one `useState` per component or hook. Related state should be modeled as a single tagged union (one `useState` or `useReducer`) so that invalid combinations cannot be represented.

Not included in `recommended`.

**Valid:**

```typescript
type State =
  | { readonly kind: "idle" }
  | { readonly kind: "loading" }
  | { readonly kind: "loaded"; readonly data: Data };

function C() {
  const [state, setState] = useState<State>({ kind: "idle" });
}
```

**Invalid:**

```typescript
function C() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Data | null>(null); // second useState
}
```

This rule has no configuration options. See [docs](docs/rules/no-use-state.md) for details.

**Example configuration:**

```javascript
{
  'luma-ts/no-use-state': 'error'
}
```
