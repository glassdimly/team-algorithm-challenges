// A compact reporter for node:test.
//
//   buildTree
//     ✓ single root
//     ✗ several roots
//         expected [ 'a', 'b' ]
//         got      [ 'a' ]
//   ○ depth: not started (3 tests)
//
//   tree-from-rows: 9 of 21 passing · 1 failing · 11 not started
//
// Each test is one line. A failure shows only what was expected and what came
// back, plus the line of your code that threw (no runner stack frames). A group
// whose functions still throw the starter 'TODO' collapses to a single line.
import { inspect } from 'node:util';
import path from 'node:path';

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const green = paint(32),
  red = paint(31),
  dim = paint(2),
  yellow = paint(33),
  bold = paint(1);

const ROOT = process.cwd();

// The starter files throw new Error('TODO'). Treat that as "not started", not as a failure.
function isTodo(err) {
  const cause = err?.cause ?? err;
  return cause?.message === 'TODO' || cause?.actual?.message === 'TODO';
}

const show = (v) => {
  const s = inspect(v, { depth: 4, breakLength: Infinity, maxArrayLength: 12, maxStringLength: 80 });
  return s.length > 160 ? `${s.slice(0, 157)}...` : s;
};

// The first stack frame that points into a challenge file the person wrote.
function whereItThrew(err) {
  for (const line of String(err?.stack ?? '').split('\n')) {
    const m = line.match(/(?:file:\/\/\/?)?((?:[A-Za-z]:)?[\\/][^\s()]*?[\\/]challenges[\\/][^\s()]+?):(\d+):\d+/);
    if (m && !m[1].includes('.test.')) return `${path.relative(ROOT, decodeURI(m[1]))}:${m[2]}`;
  }
  return null;
}

// Assertions where "expected X, got Y" makes sense. For the rest (notEqual,
// match, doesNotThrow...) the assertion's own first line says it better.
const COMPARISONS = new Set([
  'strictEqual',
  'deepStrictEqual',
  'equal',
  'deepEqual',
  '==',
  '===',
  'partialDeepStrictEqual',
]);

function explain(err) {
  const cause = err?.cause ?? err;
  if (typeof cause === 'string') return [cause];
  const out = [];
  if (cause?.operator === 'throws' || cause?.operator === 'rejects') {
    // assert.throws / assert.rejects: either nothing was thrown, or the wrong thing was.
    const verb = cause.operator === 'throws' ? 'throw' : 'reject';
    out.push(
      cause.actual instanceof Object && cause.actual.message
        ? `threw the wrong error: ${cause.actual.message}`
        : `expected it to ${verb} with an Error, but it ${verb === 'throw' ? 'returned normally' : 'resolved'}`,
    );
  } else if (COMPARISONS.has(cause?.operator)) {
    out.push(`expected ${green(show(cause.expected))}`);
    out.push(`got      ${red(show(cause.actual))}`);
  } else if (cause?.code === 'ERR_ASSERTION') {
    if (cause.operator === 'doesNotThrow' || cause.operator === 'doesNotReject') {
      out.push(`expected no error, but it threw: ${cause.actual?.message ?? show(cause.actual)}`);
      // point at the line in your code that threw
      const where = whereItThrew(cause.actual);
      if (where) out.push(dim(`at ${where}`));
      return out;
    }
    out.push(cause.message.split('\n')[0]);
  } else {
    const name = cause?.name && cause.name !== 'Error' ? `${cause.name}: ` : '';
    out.push(`${name}${String(cause?.message ?? cause).split('\n')[0]}`);
  }
  const where = whereItThrew(cause);
  if (where) out.push(dim(`at ${where}`));
  return out;
}

// node:test reports a group only after all its tests, so collect results and
// print each top-level group once it closes.
export default async function* compactReporter(source) {
  let pending = []; // finished items not yet claimed by a parent group
  let totals = { pass: 0, fail: 0, todo: 0, skip: 0 };
  let challenges = new Set();

  const leaf = (data, status) => ({
    kind: 'test',
    name: data.name,
    nesting: data.nesting,
    status,
    error: data.details?.error,
  });

  function render(item, indent) {
    const pad = '  '.repeat(indent);
    if (item.kind === 'test') {
      if (item.status === 'pass') return [`${pad}${green('✓')} ${item.name}`];
      if (item.status === 'todo') return [`${pad}${yellow('○')} ${item.name} ${dim('(not started)')}`];
      if (item.status === 'skip') return [`${pad}${dim(`- ${item.name} (skipped)`)}`];
      return [`${pad}${red('✗')} ${item.name}`, ...explain(item.error).map((l) => `${pad}    ${l}`)];
    }
    // A group: collapse it when nothing in it has been started yet.
    const leaves = flatten(item);
    if (leaves.length && leaves.every((t) => t.status === 'todo')) {
      return [
        `${pad}${yellow('○')} ${bold(item.name)}${dim(`: not started (${leaves.length} test${leaves.length === 1 ? '' : 's'})`)}`,
      ];
    }
    return [`${pad}${bold(item.name)}`, ...item.children.flatMap((c) => render(c, indent + 1))];
  }
  const flatten = (item) => (item.kind === 'test' ? [item] : item.children.flatMap(flatten));

  function count(item) {
    for (const t of flatten(item)) totals[t.status]++;
  }

  for await (const { type, data } of source) {
    if (type === 'test:stdout' || type === 'test:stderr') {
      // console.log from your code: shown, but marked so it stands apart from results.
      yield data.message.replace(/^(?=.)/gm, dim('│ '));
      continue;
    }
    if (type === 'test:diagnostic') {
      // The runner's own summary ("tests 21", "pass 3"...) arrives as diagnostics at
      // the end of each run. Replace it with ours; print it once, on the last line.
      if (data.message.startsWith('duration_ms')) {
        yield summary(totals, challenges);
        totals = { pass: 0, fail: 0, todo: 0, skip: 0 };
        challenges = new Set();
      }
      continue;
    }
    if (type !== 'test:pass' && type !== 'test:fail') continue;

    if (data.file) {
      const m = data.file.match(/[\\/]challenges[\\/]([^\\/]+)[\\/]/);
      if (m) challenges.add(m[1]);
    }

    // Anything already finished one level deeper belongs to this event: its tests
    // (for a describe) or its subtests (for a test that calls t.test()).
    const children = pending.filter((p) => p.nesting > data.nesting);
    pending = pending.filter((p) => p.nesting <= data.nesting);

    let item;
    if (path.resolve(ROOT, data.name ?? '') === data.file) {
      // The whole file failed before any test ran (a syntax error, a bad import).
      // Node 20 names it by absolute path, Node 22 by relative path.
      if (type !== 'test:fail') continue;
      item = {
        kind: 'test',
        name: `could not load ${path.relative(ROOT, data.file)}`,
        nesting: data.nesting,
        status: 'fail',
        error: 'the error is printed above (look for the │ lines)',
      };
    } else if (data.details?.type === 'suite' || children.length) {
      item = { kind: 'group', name: data.name, nesting: data.nesting, children };
    } else {
      const status = data.skip
        ? 'skip'
        : type === 'test:pass'
          ? 'pass'
          : data.todo
            ? 'skip' // { todo: true } tests don't count as failures in node:test either
            : isTodo(data.details?.error)
              ? 'todo'
              : 'fail';
      item = leaf(data, status);
    }

    if (item.nesting === 0) {
      count(item);
      yield render(item, 0).join('\n') + '\n';
    } else {
      pending.push(item);
    }
  }
}

function summary(t, challenges) {
  const total = t.pass + t.fail + t.todo + t.skip;
  const label = challenges.size === 1 ? [...challenges][0] : `${challenges.size} challenges`;
  const parts = [`${t.pass === total ? green(`${t.pass} of ${total} passing`) : `${t.pass} of ${total} passing`}`];
  if (t.fail) parts.push(red(`${t.fail} failing`));
  if (t.todo) parts.push(yellow(`${t.todo} not started`));
  if (t.skip) parts.push(dim(`${t.skip} skipped`));
  return `\n${bold(label)}: ${parts.join(dim(' · '))}\n`;
}
