# Algorithm challenges

Hands-on coding challenges for keeping algorithm and data-structure skills sharp. Each one comes with tests, a study guide where there is one, and a reference solution, in JavaScript, TypeScript, C# and Python.

## The challenges

| Challenge | Topics | Languages |
| --- | --- | --- |
| [Tree from rows](challenges/tree-from-rows) | hash maps, recursion and its limits, iterative tree walks, messy input | JS · TS · C# · Python |

## Setup

You need [Node.js](https://nodejs.org) 20.6 or later. For the other languages you also need the [.NET SDK](https://dotnet.microsoft.com/download) 8 or later (C#) or [Python](https://www.python.org/downloads/) 3.12 or later (the latest is best). Python needs no packages. Install only what you'll use.

```sh
git clone https://github.com/glassdimly/team-algorithm-challenges.git
cd team-algorithm-challenges
npm install
```

## Doing a challenge

1. Open the challenge's folder and read its `README.md`.
2. Pick a language, open its `exercise` file, and replace each `TODO` (`NotImplementedException` in C#, `NotImplementedError` in Python) with your code.
3. Run the tests:

```sh
npm test tree-from-rows          # JavaScript
npm run ts tree-from-rows        # TypeScript
npm run cs tree-from-rows        # C#
npm run py tree-from-rows        # Python
npm run watch tree               # JavaScript, re-run on every save
npm run ts -- --watch tree       # the same for TypeScript (or --cs, --py)
npm test                         # every challenge
```

A name prefix is enough: `npm test tree` runs `tree-from-rows`.

The output is one line per test. A group you haven't started yet shows up as a single line, and a failing test shows only what it expected and what it got:

```
buildTree
  ✓ single root
  ✓ child listed before its parent
  ✗ several roots
      expected [ 'a', 'b' ]
      got      [ 'a' ]
depth
  ✓ single node is 1
  ✗ bonus: 100,000-deep chain without stack overflow
      RangeError: Maximum call stack size exceeded
      at challenges/tree-from-rows/js/exercise.js:31
○ longestPath: not started (3 tests)

tree-from-rows: 4 of 21 passing · 2 failing · 15 not started
```

Anything your code prints (`console.log`, `Console.WriteLine`, `print`) shows up marked with `│`, just above the group it came from.

Each language's `solution` file has a worked answer. Look only after you've tried. `npm run solutions` runs every test against the solutions, and they should all pass.

To keep your work separate, commit it on your own branch or in your own fork. Please don't push solutions to `main`.

## Lint and formatting

```sh
npm run lint        # check every language (CI runs this too)
npm run lint:fix    # fix what can be fixed automatically
```

| Language | Lint | Format |
| --- | --- | --- |
| JavaScript, TypeScript | ESLint, plus `tsc` type checks | Prettier |
| C# | .NET analyzers (`latest-recommended`, warnings fail) | `dotnet format` |
| Python | Ruff | Ruff |

The JS, TS and C# tools come with `npm install` and the .NET SDK. For Python, install Ruff (`brew install ruff` or `pipx install ruff`). A tool that isn't installed is skipped with a note, so you only need the ones for the languages you use.

## Adding a challenge

```sh
npm run new two-sum                     # every language
npm run new two-sum -- --langs js,py    # only some
```

This creates `challenges/two-sum/` with a README template and, for each language, an `exercise`, a `solution` and a test file. It's all wired up, so `npm run solutions two-sum` passes straight away. Then:

1. Write the problem in `README.md`, and in the comment at the top of each `exercise` file.
2. Write the tests, then a solution that passes them.
3. Check with `npm run solutions two-sum` and `npm run lint`.
4. Add a row to the table at the top of this README.

An optional `GUIDE.md` next to the README can explain the ideas without giving away the answer.

### Layout

```
challenges/
  Directory.Build.props        shared C# project settings
  <challenge>/
    README.md                  the problem
    GUIDE.md                   optional study guide
    js/  exercise.js  solution.js  <challenge>.test.js
    ts/  exercise.ts  solution.ts  <challenge>.test.ts  (types.ts)
    csharp/  Exercise.cs  Solution.cs  Tests.cs  <Challenge>.csproj
    python/  exercise.py  solution.py  <challenge>_test.py  (models.py)
lib/
  js/load.js                   tests import exercise.* (or solution.* in solutions mode)
  csharp/MiniTest.cs           small C# test harness with the same compact output
  python/minitest.py           the same for Python (standard library only)
scripts/
  run.js                       npm test / ts / cs / py / watch / solutions
  reporter.js                  the compact node:test reporter
  new.js                       npm run new
```

JavaScript and TypeScript tests use Node's built-in test runner (`node:test`). TypeScript runs through [tsx](https://tsx.is), which strips types without checking them, so use `npm run typecheck` to see type errors. Each C# challenge is a small console app that builds either `Exercise.cs` or `Solution.cs`, and tests run on a 1 MB stack so that recursion limits match on every OS. Python tests are plain scripts using a small harness from the standard library, so there is nothing to `pip install`.
