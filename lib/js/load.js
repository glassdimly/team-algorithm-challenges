// Loads the code under test that sits next to a test file.
// By default that's exercise.js / exercise.ts (your work); with SOLUTIONS=1
// (`npm run solutions`) it's the reference solution instead.
//
//   const { buildTree } = await load(import.meta.url);
export function load(testFileUrl) {
  const ext = testFileUrl.endsWith('.ts') ? 'ts' : 'js';
  const file = process.env.SOLUTIONS ? `solution.${ext}` : `exercise.${ext}`;
  return import(new URL(`./${file}`, testFileUrl).href);
}
