// ESLint flat config. `npm run lint` runs it over the whole repository and fails on warnings.
// Each rule is set in one block only: when two blocks set a rule for the same file, the later
// block's options replace the earlier one's.
const { defineConfig, globalIgnores } = require('eslint/config');
const tsParser = require('@typescript-eslint/parser');
const tsPlugin = require('@typescript-eslint/eslint-plugin');

// A leading underscore marks a name that is unused on purpose.
const unusedNames = { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' };

module.exports = defineConfig([
  // Build output only. ESLint leaves out node_modules and .git itself.
  globalIgnores(['dist/', 'release/', 'coverage/']),
  {
    // No preset: the rules below are this repository's own choice, each with its reason.
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        // tsconfig.json leaves out the tests, e2e and the Vitest configs so the build does not
        // emit them. tsconfig.eslint.json adds them, so the type-aware rule below sees every file.
        project: './tsconfig.eslint.json',
        tsconfigRootDir: __dirname,
      },
    },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: {
      // Dead names hide mistakes, such as an import left behind by a refactor.
      '@typescript-eslint/no-unused-vars': ['error', unusedNames],
      // A promise nobody awaits loses its error: in the main process that is an unhandled
      // rejection. Mark a deliberate one with `void`.
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    // App code only: the tests and the Vitest configs are left out of both rules.
    files: ['src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      // `any` turns off type checking for everything it touches. Use `unknown` and narrow it.
      // Tests are left out because they reach the preload bridge on `window` and stub modules
      // through `any`.
      '@typescript-eslint/no-explicit-any': 'error',
      // App code logs through console.warn and console.error. console.log is for the few status
      // lines that carry a disable comment, so a leftover debug print fails lint. Tests may print.
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Plain JavaScript (this file, clipboard-test.js) is CommonJS and is in no tsconfig, so it
    // gets the core rule for unused names, not the typescript-eslint one.
    files: ['**/*.js'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { 'no-unused-vars': ['error', unusedNames] },
  },
]);
