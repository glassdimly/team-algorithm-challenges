#!/usr/bin/env node
// Runs challenge tests.
//
//   npm test                       every challenge, JavaScript
//   npm test tree                  challenges whose name starts with "tree"
//   npm run ts tree                TypeScript version
//   npm run cs tree                C# version
//   npm run py tree                Python version
//   npm run watch tree             re-run on every save (add --ts / --cs / --py for other languages)
//   npm run solutions              run the reference solutions in every language
//
// Flags (after `--` when going through npm, e.g. `npm test -- --ts --watch tree`):
//   --js --ts --cs --py   pick languages (default: --js; --all for every language)
//   --solutions      test solution.* instead of exercise.*
//   --watch          re-run on save
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, watch as watchFiles } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHALLENGES = path.join(ROOT, 'challenges');
const LANGS = { js: 'js', ts: 'ts', cs: 'csharp', py: 'python' };
const PY_MIN = [3, 12]; // oldest Python the challenges support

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

const env = {
  ...process.env,
  DOTNET_NOLOGO: '1',
  PYTHONDONTWRITEBYTECODE: '1', // no __pycache__ folders next to your code
  PYTHONIOENCODING: 'utf-8', // ✓ and ✗ print on Windows consoles too
  ...(solutions ? { SOLUTIONS: '1' } : {}),
};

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
  // In watch mode, runPython returns a promise that never settles: it keeps running until Ctrl+C.
  const code = await (lang === 'cs' ? runDotnet(dirs) : lang === 'py' ? runPython(dirs) : runNode(lang, dirs));
  if (code !== 0) failed = true;
}
process.exit(failed ? 1 : 0);

function runNode(lang, dirs) {
  const ext = lang === 'ts' ? '.test.ts' : '.test.js';
  const files = dirs.flatMap((d) =>
    readdirSync(d)
      .filter((f) => f.endsWith(ext))
      .map((f) => path.relative(ROOT, path.join(d, f))),
  );
  // With no files, `node --test` would go looking for every test in the repo.
  if (!files.length) {
    console.log(`(no ${ext} files in ${dirs.map((d) => path.relative(ROOT, d)).join(', ')})`);
    return 0;
  }
  const nodeArgs = [
    ...(lang === 'ts' ? ['--import', 'tsx'] : []),
    '--test',
    '--test-reporter',
    './scripts/reporter.js',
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

function runPython(dirs) {
  const python = findPython();
  if (!python) {
    console.error(`The Python challenges need Python ${PY_MIN.join('.')} or later: https://www.python.org/downloads/`);
    return 1;
  }
  const files = dirs.flatMap((d) =>
    readdirSync(d)
      .filter((f) => f.endsWith('_test.py'))
      .map((f) => path.join(d, f)),
  );
  const runAll = () => {
    let status = 0;
    for (const f of files) {
      const r = spawnSync(python, [f], { cwd: ROOT, env, stdio: 'inherit' });
      if (r.status !== 0) status = 1;
    }
    return status;
  };
  if (!watch) return runAll();

  // Re-run whenever a .py file in these challenges (or the shared harness) changes.
  runAll();
  let timer;
  for (const dir of [...dirs, path.join(ROOT, 'lib', 'python')]) {
    watchFiles(dir, (_event, file) => {
      if (!String(file).endsWith('.py')) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        console.log(`\n${'─'.repeat(50)}\n`);
        runAll();
      }, 150);
    });
  }
  console.log('Watching for changes. Ctrl+C to stop.');
  return new Promise(() => {}); // keep running until Ctrl+C
}

// The newest Python on this machine that's new enough. Plain `python3` is often an
// old system copy (macOS ships 3.9), so try versioned names first. PYTHON overrides.
function findPython() {
  const names = process.env.PYTHON
    ? [process.env.PYTHON]
    : [...Array.from({ length: 10 }, (_, i) => `python3.${20 - i}`), 'python3', 'python', 'py'];
  const check = `import sys; sys.exit(0 if sys.version_info >= (${PY_MIN.join(', ')}) else 1)`;
  return names.find((name) => spawnSync(name, ['-c', check], { stdio: 'ignore' }).status === 0);
}
