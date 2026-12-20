/**
 * Day 01 — The Super Tiny Compiler
 * Reference: https://github.com/jamiebuilds/the-super-tiny-compiler
 *
 * Compiles Lisp-style S-expressions into C-style JavaScript calls:
 *   "(add 2 (subtract 4 2))"  -->  "add(2, subtract(4, 2));"
 */

/**
 * Stage 1: Lexical Analysis (Tokenizer)
 * Scans raw input character-by-character and emits flat tokens.
 */
function tokenizer(input) {
  let current = 0;
  const tokens = [];

  while (current < input.length) {
    let char = input[current];

    if (char === '(' || char === ')') {
      tokens.push({ type: 'paren', value: char });
      current++;
      continue;
    }

    if (/\s/.test(char)) {
      current++;
      continue;
    }

    if (/[0-9]/.test(char)) {
      let value = '';
      while (current < input.length && /[0-9]/.test(char)) {
        value += char;
        char = input[++current];
      }
      tokens.push({ type: 'number', value });
      continue;
    }

    if (char === '"') {
      let value = '';
      char = input[++current]; // skip opening quote
      while (current < input.length && char !== '"') {
        value += char;
        char = input[++current];
      }
      if (char !== '"') {
        throw new SyntaxError('Unterminated string literal');
      }
      current++; // skip closing quote
      tokens.push({ type: 'string', value });
      continue;
    }

    if (/[a-z]/i.test(char)) {
      let value = '';
      while (current < input.length && /[a-z]/i.test(char)) {
        value += char;
        char = input[++current];
      }
      tokens.push({ type: 'name', value });
      continue;
    }

    throw new TypeError(`Unexpected character: ${char}`);
  }

  return tokens;
}

/**
 * Stage 2: Syntactic Analysis (Recursive Descent Parser)
 * Converts flat tokens into a nested Lisp-style Abstract Syntax Tree (AST).
 */
function parser(tokens) {
  let current = 0;

  function walk() {
    let token = tokens[current];

    if (token.type === 'number') {
      current++;
      return { type: 'NumberLiteral', value: token.value };
    }

    if (token.type === 'string') {
      current++;
      return { type: 'StringLiteral', value: token.value };
    }

    if (token.type === 'paren' && token.value === '(') {
      token = tokens[++current]; // move to function name
      const node = {
        type: 'CallExpression',
        name: token.value,
        params: [],
      };

      token = tokens[++current]; // move to first param
      while (
        token &&
        (token.type !== 'paren' || (token.type === 'paren' && token.value !== ')'))
      ) {
        node.params.push(walk());
        token = tokens[current];
      }

      current++; // skip closing ')'
      return node;
    }

    throw new TypeError(`Unexpected token type: ${token.type}`);
  }

  const ast = { type: 'Program', body: [] };
  while (current < tokens.length) {
    ast.body.push(walk());
  }

  return ast;
}

/**
 * AST Traverser (Visitor Pattern)
 * Walks the AST depth-first and invokes visitor enter/exit hooks.
 */
function traverser(ast, visitor) {
  function traverseArray(array, parent) {
    array.forEach((child) => traverseNode(child, parent));
  }

  function traverseNode(node, parent) {
    const methods = visitor[node.type];
    if (methods && methods.enter) {
      methods.enter(node, parent);
    }

    switch (node.type) {
      case 'Program':
        traverseArray(node.body, node);
        break;
      case 'CallExpression':
        traverseArray(node.params, node);
        break;
      case 'NumberLiteral':
      case 'StringLiteral':
        break;
      default:
        throw new TypeError(`Unknown AST node type: ${node.type}`);
    }

    if (methods && methods.exit) {
      methods.exit(node, parent);
    }
  }

  traverseNode(ast, null);
}

/**
 * Stage 3: AST Transformation
 * Maps the Lisp AST into a target C-style JavaScript AST using `_context` links.
 */
function transformer(ast) {
  const newAst = { type: 'Program', body: [] };
  ast._context = newAst.body;

  traverser(ast, {
    NumberLiteral: {
      enter(node, parent) {
        parent._context.push({
          type: 'NumberLiteral',
          value: node.value,
        });
      },
    },
    StringLiteral: {
      enter(node, parent) {
        parent._context.push({
          type: 'StringLiteral',
          value: node.value,
        });
      },
    },
    CallExpression: {
      enter(node, parent) {
        let expression = {
          type: 'CallExpression',
          callee: {
            type: 'Identifier',
            name: node.name,
          },
          arguments: [],
        };

        // Child literals/calls push into this expression's arguments
        node._context = expression.arguments;

        // Top-level calls in JS are wrapped in ExpressionStatement
        if (parent.type !== 'CallExpression') {
          expression = {
            type: 'ExpressionStatement',
            expression,
          };
        }

        parent._context.push(expression);
      },
    },
  });

  return newAst;
}

/**
 * Stage 4: Code Generation
 * Recursively prints the transformed AST into JavaScript source text.
 */
function codeGenerator(node) {
  switch (node.type) {
    case 'Program':
      return node.body.map(codeGenerator).join('\n');
    case 'ExpressionStatement':
      return `${codeGenerator(node.expression)};`;
    case 'CallExpression':
      return `${codeGenerator(node.callee)}(${node.arguments.map(codeGenerator).join(', ')})`;
    case 'Identifier':
      return node.name;
    case 'NumberLiteral':
      return node.value;
    case 'StringLiteral':
      return `"${node.value}"`;
    default:
      throw new TypeError(`Unknown target AST node type: ${node.type}`);
  }
}

/**
 * Full 4-Stage Compiler Pipeline
 */
function compiler(input) {
  const tokens = tokenizer(input);
  const ast = parser(tokens);
  const newAst = transformer(ast);
  return codeGenerator(newAst);
}

if (require.main === module) {
  const sample = '(add 2 (subtract 4 2))';
  console.log('Input :', sample);
  console.log('Output:', compiler(sample));
}

module.exports = {
  tokenizer,
  parser,
  traverser,
  transformer,
  codeGenerator,
  compiler,
};
