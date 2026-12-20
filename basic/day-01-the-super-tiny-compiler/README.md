# Day 01: The Super Tiny Compiler

- **Source Repository:** [jamiebuilds/the-super-tiny-compiler](https://github.com/jamiebuilds/the-super-tiny-compiler)
- **Tier:** Basic (Day 1 / 50)
- **Language:** JavaScript (Node.js, zero dependencies)

---

## 1. Overview & Why It Matters

`the-super-tiny-compiler` strips away the complexity of production compilers (like Babel or LLVM) to demonstrate the **complete 4-stage compiler architecture** in a few hundred lines of readable code.

It compiles **Lisp-style S-expressions** into **C-style JavaScript function calls**:

```text
Input (Lisp):   (add 2 (subtract 4 2))
Output (JS):    add(2, subtract(4, 2));
```

Understanding this project gives you the mental model behind Babel, TypeScript, ESLint, and Prettier—all of which follow the exact same **Tokenize → Parse → Traverse/Transform → Print** pipeline.

---

## 2. High-Level Architecture

```mermaid
flowchart LR
    A["Input String\n(add 2 (subtract 4 2))"] --> B["1. tokenizer()\nLexical Analysis"]
    B --> C["Tokens Array\n[{paren}, {name}, ...]"]
    C --> D["2. parser()\nRecursive Descent"]
    D --> E["Source AST\n(Lisp-style tree)"]
    E --> F["3. transformer() + traverser()\nVisitor Pattern"]
    F --> G["Target AST\n(JS-style tree)"]
    G --> H["4. codeGenerator()\nRecursive Printer"]
    H --> I["Output String\nadd(2, subtract(4, 2));"]
```

---

## 3. How Each Stage Works

### Stage 1: `tokenizer(input)` — Lexical Analysis
Scans the input string character-by-character using a `current` cursor and groups characters into typed tokens:
- `(` and `)` → `{ type: 'paren', value: '(' | ')' }`
- Whitespace (`\s`) → skipped (used only as a delimiter)
- Digits (`[0-9]+`) → `{ type: 'number', value: '2' }`
- Quoted text (`"..."`) → `{ type: 'string', value: '...' }`
- Identifiers (`[a-z]+`) → `{ type: 'name', value: 'add' }`

### Stage 2: `parser(tokens)` — Recursive Descent Parsing
Turns the flat token list into a nested **Abstract Syntax Tree (AST)** using a recursive `walk()` function:
- `number` token → `NumberLiteral` node
- `string` token → `StringLiteral` node
- `(` token → `CallExpression` node whose `params` are populated by recursively calling `walk()` until the matching `)` is reached.

Because `walk()` calls itself whenever it encounters a nested `(`, arbitrarily deep expressions like `(add 2 (subtract 4 2))` are parsed naturally without manual stack management.

### Stage 3: `traverser(ast, visitor)` & `transformer(ast)` — Visitor Pattern
1. **`traverser`** performs a depth-first walk of the Lisp AST and invokes `visitor[node.type].enter(node, parent)` (and `exit` if defined).
2. **`transformer`** builds a **new** JavaScript-shaped AST (`newAst`) by attaching a `_context` reference on each parent node pointing to the array in `newAst` where its children belong:
   - `ast._context = newAst.body`
   - Inside `CallExpression.enter`, it creates `{ type: 'CallExpression', callee: { type: 'Identifier', name }, arguments: [] }` and sets `node._context = expression.arguments`.
   - If the parent is **not** a `CallExpression` (meaning it's a top-level call), it wraps the node in an `ExpressionStatement` so the output ends with `;`.

### Stage 4: `codeGenerator(node)` — Code Generation
Recursively formats each node of `newAst` into a string:
- `Program` → joins body statements with `\n`
- `ExpressionStatement` → `<expression>;`
- `CallExpression` → `<callee>(<arg1>, <arg2>)`
- `Identifier` / `NumberLiteral` → raw name/value
- `StringLiteral` → `"<value>"`

---

## 4. Files in This Directory

| File | Purpose |
|---|---|
| [`compiler.js`](./compiler.js) | Clean, runnable implementation of all 4 compiler stages + CLI demo |
| [`test.js`](./test.js) | Unit & end-to-end assertions for every stage |
| [`README.md`](./README.md) | Architecture guide and code walkthrough |

---

## 5. Run Locally

```bash
# Run the compiler demo
node compiler.js

# Run the test suite
node test.js
```

Expected output:
```text
All Day 01 compiler tests passed!
```

---

## 6. Key Engineering Takeaways
1. **Separation of concerns:** Parsing, transforming, and printing are completely decoupled via the AST data structure.
2. **Never mutate the source AST in-place when target shapes differ:** Building `newAst` via `_context` references keeps transformation clean and predictable.
3. **Visitor pattern scales:** Adding new syntax (e.g., `BooleanLiteral` or `BinaryExpression`) only requires adding a node handler in `parser`, `traverser`, `transformer`, and `codeGenerator`.
