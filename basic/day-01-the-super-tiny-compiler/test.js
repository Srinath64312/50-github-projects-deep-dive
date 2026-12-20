const assert = require('assert');
const {
  tokenizer,
  parser,
  transformer,
  codeGenerator,
  compiler,
} = require('./compiler');

const input = '(add 2 (subtract 4 2))';
const output = 'add(2, subtract(4, 2));';

const expectedTokens = [
  { type: 'paren', value: '(' },
  { type: 'name', value: 'add' },
  { type: 'number', value: '2' },
  { type: 'paren', value: '(' },
  { type: 'name', value: 'subtract' },
  { type: 'number', value: '4' },
  { type: 'number', value: '2' },
  { type: 'paren', value: ')' },
  { type: 'paren', value: ')' },
];

const expectedAst = {
  type: 'Program',
  body: [
    {
      type: 'CallExpression',
      name: 'add',
      params: [
        { type: 'NumberLiteral', value: '2' },
        {
          type: 'CallExpression',
          name: 'subtract',
          params: [
            { type: 'NumberLiteral', value: '4' },
            { type: 'NumberLiteral', value: '2' },
          ],
        },
      ],
    },
  ],
};

const expectedNewAst = {
  type: 'Program',
  body: [
    {
      type: 'ExpressionStatement',
      expression: {
        type: 'CallExpression',
        callee: { type: 'Identifier', name: 'add' },
        arguments: [
          { type: 'NumberLiteral', value: '2' },
          {
            type: 'CallExpression',
            callee: { type: 'Identifier', name: 'subtract' },
            arguments: [
              { type: 'NumberLiteral', value: '4' },
              { type: 'NumberLiteral', value: '2' },
            ],
          },
        ],
      },
    },
  ],
};

assert.deepStrictEqual(tokenizer(input), expectedTokens, 'Tokenizer output mismatch');
assert.deepStrictEqual(parser(expectedTokens), expectedAst, 'Parser AST mismatch');
assert.deepStrictEqual(transformer(expectedAst), expectedNewAst, 'Transformer AST mismatch');
assert.strictEqual(codeGenerator(expectedNewAst), output, 'CodeGenerator output mismatch');
assert.strictEqual(compiler(input), output, 'End-to-end compiler output mismatch');

// Additional check for string literals and multi-statement input
assert.strictEqual(
  compiler('(concat "hello" "world")'),
  'concat("hello", "world");',
  'String literal compilation mismatch'
);

console.log('All Day 01 compiler tests passed!');
