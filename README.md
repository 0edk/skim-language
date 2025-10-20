# Skim
Skim is a proof-of-concept operator-oriented programming language.

## Usage
Run `qjs_skim.js` with [QuickJS]( https://bellard.org/quickjs/ ):
```sh
qjs qjs_skim.js
```
Or run `repl_skim.lua`:
```sh
lua repl_skim.lua
```

Either program acts as a REPL: enter Skim expressions and see them evaluated.
The Lua version keeps variables between expressions; the JavaScript version uses a new set of variables each time.

## Syntax
A Skim program is a sequence of tokens, taken as a tree of binary operations.
Each token can be:
- an operator, from those tabulated below
- an identifier, `/[a-zA-Z_][a-zA-Z0-9_]*/`
- a number, `/(0|[1-9][0-9]*)/`
- a paren, `(` or `)`

These are the operators, by precedence levels, tight to loose:
|Associativity  |Operator(s)|
|---------------|-----------|
|Left           |`@`        |
|Left           |`*`, `/`   |
|Left           |`+`, `-`   |
|Left           |`<`, `==`  |
|Right          |`:`        |
|Left           |`?`        |
|Right          |`=>`       |
|Right          |`:=`       |
|Left           |`;`        |

Whitespace between tokens is allowed and ignored.
Between any two tokens, another may be inserted: take the left token as the row, the right token as the column, and look in the following table.

{% rowheaders %}

|   |op |id |num|(  |)  |
|---|---|---|---|---|---|
|op |`_`|   |   |   |`_`|
|id |   |`@`|`@`|`@`|   |
|num|   |`@`|`@`|`@`|   |
|(  |`_`|   |   |   |`_`|
|)  |   |`@`|`@`|`@`|   |

The start of the code is treated like `(`, and the end like `)`.
After tokens are inserted, the sequence can be parsed to a tree, per the usual infix syntax.

## Semantics
A value in Skim is null, an integer, a pair of values, or a function.
Null is treated as false; all else as true, especially the integer 1.

To execute a Skim program is to execute the operation at the root of its tree.
To execute an operation, consider the operator.
Parentheses serve only to override precedence, not to affect execution.

Operators `*`, `/`, `+`, `-`, `<`, `==`, and `;` execute both their children, and combine them:
- `*`, `/`, `+`, `-` apply integer arithmetic
- `<` compares integers
- `==` compares integers, or pairs by object identity
- `;` gives the value from the right child

`@` executes both children and calls the function on the left with the argument from the right.

`:` executes both children and combines them to a pair.

`?` executes its left child and uses it as a boolean to pick an item from the pair that comes from executing the right child.
If the right child is rooted with a `:`, it's lazily evaluated: only the side of the pair that gets picked is executed.

`=>` makes a function, such that the left child identifies a parameter for the expression of the right child.

`:=` executes its right child and saves that to the identifier on the left.

## History
"Skim" comes from ["Scheme"]( https://en.wikipedia.org/wiki/Scheme_%28programming_language%29 ) and the connoted simplicity of skim milk.
It was invented in 2022, slightly refined in 2023, and documented in 2025.

