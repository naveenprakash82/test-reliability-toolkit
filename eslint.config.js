'use strict';

const globals = require('globals');

module.exports = [
  { ignores: ['**/node_modules/**'] },
  {
    files: ['bin/**/*.js', 'src/**/*.js', 'scripts/**/*.js', 'test/**/*.js', 'demo/browser/**/*.js', 'eslint.config.js', 'evaluation/**/*.js', 'examples/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: globals.node
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      semi: ['error', 'always'],
      quotes: ['error', 'single', { avoidEscape: true, allowTemplateLiterals: true }],
      'no-trailing-spaces': 'error'
    }
  },
  {
    files: ['test/fixtures/jest-retries/**/*.js'],
    languageOptions: { globals: { ...globals.jest } }
  },
  {
    files: ['demo/browser/**/*.js'],
    languageOptions: { globals: { ...globals.mocha, ...globals.browser, browser: 'readonly', $: 'readonly', $$: 'readonly', expect: 'readonly' } }
  }
];
