#!/usr/bin/env node
// Runs challenge tests.
//
//   npm test                       every challenge, JavaScript
//   npm test tree                  challenges whose name starts with "tree"
//   npm run ts tree                TypeScript version
//   npm run cs tree                C# version
//   npm run watch tree             re-run on every save (add --ts / --cs for other languages)
//   npm run solutions              run the reference solutions in every language
//
// Flags (after `--` when going through npm, e.g. `npm test -- --ts --watch tree`):
//   --js --ts --cs   pick languages (default: --js; --all for every language)
//   --solutions      test solution.* instead of exercise.*
//   --watch          re-run on save
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHALLENGES = path.join(ROOT, 'challenges');
const LANGS = { js: 'js', ts: 'ts', cs: 'csharp' };

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const names = args.filter((a) => !a.startsWith('--'));

let langs = Object.keys(LANGS).filter((l) => flags.has(`--${l}`));
if (flags.has('--all')) langs = Object.keys(LANGS);
if (!langs.length) langs = ['js'];
const solutions = flags.has('--solutions');
const watch = flags.has('--watch');

const all = readdirSync(CHALLENGES, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();
const picked = names.length ? all.filter((c) => names.some((n) => c.startsWith(n))) : all;
if (!picked.length) {
  console.error(`No challenge matches ${names.join(', ')}. There are: ${all.join(', ')}`);
  process.exit(1);
}

const env = { ...process.env, DOTNET_NOLOGO: '1', ...(solutions ? { SOLUTIONS: '1' } : {}) };

if (watch && langs.length > 1) {
  console.error('--watch works with one language at a time.');
  process.exit(1);
}
if (watch && langs[0] === 'cs' && picked.length > 1) {
  console.error(`--watch for C# works with one challenge at a time. Name one: ${picked.join(', ')}`);
  process.exit(1);
}

let failed = false;
for (const lang of langs) {
  const dirs = picked.map((c) => path.join(CHALLENGES, c, LANGS[lang])).filter(existsSync);
  if (!dirs.length) {
    console.log(`(no ${lang} version of ${picked.join(', ')})`);
    continue;
  }
  if (langs.length > 1) console.log(`\n── ${lang} ${'─'.repeat(40)}\n`);
  const code = lang === 'cs' ? runDotnet(dirs) : runNode(lang, dirs);
  if (code !== 0) failed = true;
}
process.exit(failed ? 1 : 0);

function runNode(lang, dirs) {
  const ext = lang === 'ts' ? '.test.ts' : '.test.js';
  const files = dirs.flatMap((d) =>
    readdirSync(d).filter((f) => f.endsWith(ext)).map((f) => path.relative(ROOT, path.join(d, f))),
  );
  // With no files, `node --test` would go looking for every test in the repo.
  if (!files.length) {
    console.log(`(no ${ext} files in ${dirs.map((d) => path.relative(ROOT, d)).join(', ')})`);
    return 0;
  }
  const nodeArgs = [
    ...(lang === 'ts' ? ['--import', 'tsx'] : []),
    '--test',
    '--test-reporter', './scripts/reporter.js',
    ...(watch ? ['--watch'] : []),
    ...files,
  ];
  return spawnSync(process.execPath, nodeArgs, { cwd: ROOT, env, stdio: 'inherit' }).status ?? 1;
}

function runDotnet(dirs) {
  if (spawnSync('dotnet', ['--version'], { stdio: 'ignore' }).error) {
    console.error('The C# challenges need the .NET SDK (8 or later): https://dotnet.microsoft.com/download');
    return 1;
  }
  let status = 0;
  for (const dir of dirs) {
    const cmd = watch ? ['watch', '--quiet', 'run'] : ['run'];
    const props = ['--verbosity', 'quiet', ...(solutions ? ['-p:Solutions=true'] : [])];
    const r = spawnSync('dotnet', [...cmd, '--project', dir, ...props], { cwd: ROOT, env, stdio: 'inherit' });
    if (r.status !== 0) status = 1;
  }
  return status;
}
