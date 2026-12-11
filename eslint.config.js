// ESLint for the JavaScript and TypeScript challenges and scripts.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['node_modules/', '**/bin/', '**/obj/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: globals.node },
    rules: {
      eqeqeq: ['error', 'smart'], // `== null` is fine; anything else must be ===
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Starter files: the parameters aren't used until you write the function.
    files: ['challenges/**/exercise.{js,ts}'],
    rules: { '@typescript-eslint/no-unused-vars': ['error', { args: 'none' }] },
  },
  prettier, // formatting is Prettier's job; turn off rules that fight it
);
