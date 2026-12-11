#!/usr/bin/env node
// Creates a new challenge folder with starter files for every language.
//
//   npm run new two-sum
//   npm run new two-sum -- --langs js,py      (only some languages)
//
// You get a README, plus for each language an exercise, a solution and a test
// file, all wired up so `npm test two-sum` runs straight away. Fill them in,
// then delete any language folder you don't want.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const langsArg = args.find((a) => a.startsWith('--langs'));
const langsIdx = args.indexOf('--langs');
const langs = (langsArg?.includes('=') ? langsArg.split('=')[1] : langsIdx >= 0 ? args[langsIdx + 1] : 'js,ts,cs,py').split(',');

if (!name || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
  console.error('Usage: npm run new <kebab-case-name, starting with a letter> [-- --langs js,ts,cs,py]');
  process.exit(1);
}
const dir = path.join(ROOT, 'challenges', name);
if (existsSync(dir)) {
  console.error(`challenges/${name} already exists.`);
  process.exit(1);
}

const title = name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
const snake = name.replace(/-/g, '_');
const pascal = name.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');

const files = {
  'README.md': `# ${title}

**Topics:** ...

What the challenge is, with a small example.

## What you build

| Function | Returns |
| --- | --- |
| \`solve(input)\` | ... |

## Pick a language

| Language | Your file | Run the tests |
| --- | --- | --- |
${langs.includes('js') ? `| JavaScript | [\`js/exercise.js\`](js/exercise.js) | \`npm test ${name}\` |\n` : ''}${langs.includes('ts') ? `| TypeScript | [\`ts/exercise.ts\`](ts/exercise.ts) | \`npm run ts ${name}\` |\n` : ''}${langs.includes('cs') ? `| C# | [\`csharp/Exercise.cs\`](csharp/Exercise.cs) | \`npm run cs ${name}\` |\n` : ''}${langs.includes('py') ? `| Python | [\`python/exercise.py\`](python/exercise.py) | \`npm run py ${name}\` |\n` : ''}
A worked answer for each language is in its \`solution\` file. Try first.
`,
};

if (langs.includes('js')) {
  files['js/exercise.js'] = `// ${title}
// Run: npm test ${name}   (re-run on save: npm run watch ${name})

/**
 * Describe exactly what to build here.
 */
export function solve(input) {
  throw new Error('TODO');
}
`;
  files['js/solution.js'] = `// Reference solution. Try the exercise first!

export function solve(input) {
  return input;
}
`;
  files[`js/${name}.test.js`] = `import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../../../lib/js/load.js';

const { solve } = await load(import.meta.url);

describe('solve', () => {
  test('example', () => {
    assert.deepEqual(solve([1, 2]), [1, 2]);
  });
});
`;
}

if (langs.includes('ts')) {
  files['ts/exercise.ts'] = `// ${title}
// Run: npm run ts ${name}   (re-run on save: npm run ts -- --watch ${name})

/**
 * Describe exactly what to build here.
 */
export function solve(input: number[]): number[] {
  throw new Error('TODO');
}
`;
  files['ts/solution.ts'] = `// Reference solution. Try the exercise first!

export function solve(input: number[]): number[] {
  return input;
}
`;
  files[`ts/${name}.test.ts`] = `import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../../../lib/js/load.js';
import type * as Solution from './solution.ts';

const { solve }: typeof Solution = await load(import.meta.url);

describe('solve', () => {
  test('example', () => {
    assert.deepEqual(solve([1, 2]), [1, 2]);
  });
});
`;
}

if (langs.includes('cs')) {
  files[`csharp/${pascal}.csproj`] = `<!-- Settings are shared in challenges/Directory.Build.props. -->
<Project Sdk="Microsoft.NET.Sdk" />
`;
  files['csharp/Exercise.cs'] = `// ${title}
// Run: npm run cs ${name}   (re-run on save: npm run cs -- --watch ${name})
namespace ${pascal};

public static class Challenge
{
    /// <summary>
    /// Describe exactly what to build here.
    /// </summary>
    public static List<int> Solve(IReadOnlyList<int> input)
    {
        throw new NotImplementedException();
    }
}
`;
  files['csharp/Solution.cs'] = `// Reference solution. Try the exercise first!
namespace ${pascal};

public static class Challenge
{
    public static List<int> Solve(IReadOnlyList<int> input) => [.. input];
}
`;
  files['csharp/Tests.cs'] = `using Challenges.Testing;
using ${pascal};

var t = new TestRunner("${name}");

t.Group("Solve", () =>
{
    t.Test("example", () => Assert.Equal([1, 2], Challenge.Solve([1, 2])));
});

return t.Run(args);
`;
}

if (langs.includes('py')) {
  files['python/exercise.py'] = `"""${title}

Run: npm run py ${name}   (re-run on save: npm run py -- --watch ${name})
"""
from __future__ import annotations


def solve(values: list[int]) -> list[int]:
    """Describe exactly what to build here."""
    raise NotImplementedError
`;
  files['python/solution.py'] = `"""Reference solution. Try the exercise first!"""
from __future__ import annotations


def solve(values: list[int]) -> list[int]:
    return list(values)
`;
  files[`python/${snake}_test.py`] = `import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../lib/python"))

from minitest import TestRunner, assert_equal, load  # noqa: E402

challenge = load(__file__)
t = TestRunner("${name}")

with t.group("solve"):

    @t.test("example")
    def _():
        assert_equal([1, 2], challenge.solve([1, 2]))


t.run()
`;
}

for (const [file, body] of Object.entries(files)) {
  const full = path.join(dir, file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, body);
}
console.log(`Created challenges/${name}/ with:\n${Object.keys(files).map((f) => `  ${f}`).join('\n')}`);
console.log(`\nTry it: npm run solutions ${name}`);
