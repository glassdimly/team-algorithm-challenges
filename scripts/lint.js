#!/usr/bin/env node
// Lints and format-checks every language.
//
//   npm run lint        check only (what CI runs)
//   npm run lint:fix    fix what can be fixed automatically, then re-check
//
//   JavaScript/TypeScript  ESLint, Prettier, tsc
//   C#                     .NET analyzers (warnings as errors), dotnet format
//   Python                 Ruff (lint + format)
//
// A tool that isn't installed is skipped with a note, so you only need the
// tools for the languages you use. CI has them all.
import { spawnSync } from 'node:child_process';
import { readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fix = process.argv.includes('--fix');
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const green = paint(32),
  red = paint(31),
  dim = paint(2),
  yellow = paint(33);

const has = (cmd) => !spawnSync(cmd, ['--version'], { stdio: 'ignore' }).error;
const npx = (bin) => path.join(ROOT, 'node_modules', '.bin', bin);

const csprojs = readdirSync(path.join(ROOT, 'challenges'))
  .map((c) => path.join(ROOT, 'challenges', c, 'csharp'))
  .filter(existsSync)
  .flatMap((d) =>
    readdirSync(d)
      .filter((f) => f.endsWith('.csproj'))
      .map((f) => path.join(d, f)),
  );

const checks = [
  { name: 'ESLint', cmd: npx('eslint'), args: ['.', ...(fix ? ['--fix'] : [])] },
  { name: 'Prettier', cmd: npx('prettier'), args: [fix ? '--write' : '--check', '.'] },
  { name: 'TypeScript', cmd: npx('tsc'), args: ['--noEmit', '-p', '.'] },
  { name: 'Ruff lint', cmd: 'ruff', args: ['check', ...(fix ? ['--fix'] : []), '.'], need: 'ruff' },
  { name: 'Ruff format', cmd: 'ruff', args: ['format', ...(fix ? [] : ['--check']), '.'], need: 'ruff' },
  ...csprojs.flatMap((p) => {
    const rel = path.relative(ROOT, p);
    return [
      // Both builds, so the analyzers see Exercise.cs and Solution.cs.
      ...['false', 'true'].map((solutions) => ({
        name: `.NET analyzers ${dim(`${rel}${solutions === 'true' ? ' (solution)' : ''}`)}`,
        cmd: 'dotnet',
        args: [
          'build',
          p,
          '--no-incremental',
          '-nologo',
          '--verbosity',
          'quiet',
          '-warnaserror',
          `-p:Solutions=${solutions}`,
        ],
        need: 'dotnet',
      })),
      {
        name: `dotnet format ${dim(rel)}`,
        cmd: 'dotnet',
        args: ['format', p, ...(fix ? [] : ['--verify-no-changes'])],
        need: 'dotnet',
      },
    ];
  }),
];

const HINTS = { ruff: 'brew install ruff (or pipx install ruff)', dotnet: 'https://dotnet.microsoft.com/download' };
const env = { ...process.env, DOTNET_NOLOGO: '1' };
let failed = 0;
for (const c of checks) {
  if (c.need && !has(c.need)) {
    console.log(`${yellow('–')} ${c.name} ${dim(`skipped: ${c.need} isn't installed (${HINTS[c.need]})`)}`);
    continue;
  }
  const r = spawnSync(c.cmd, c.args, { cwd: ROOT, env, encoding: 'utf8' });
  if (r.status === 0) {
    console.log(`${green('✓')} ${c.name}`);
  } else {
    failed++;
    console.log(`${red('✗')} ${c.name}`);
    const out = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() || String(r.error ?? '');
    console.log(
      out
        .split('\n')
        .map((l) => `    ${l}`)
        .join('\n'),
    );
  }
}
console.log(failed ? `\n${red(`${failed} check${failed === 1 ? '' : 's'} failed`)}` : `\n${green('All clean')}`);
process.exit(failed ? 1 : 0);
