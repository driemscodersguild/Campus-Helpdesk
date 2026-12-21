// ESLint v9 flat config for the server (CommonJS, Node 18+).
// Scope: `npm run lint` → src/ + server.js (temp test scripts are deleted
// before commit, per team rules).
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: { ...globals.node }
    },
    rules: {
      // Underscore-prefixed args/vars are intentionally unused (express
      // error handlers need the `next` parameter, etc.).
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      // Sequential awaits are intentional in loops (SLA sweep, status chains);
      // existing `eslint-disable` comments document each deliberate case.
      'no-await-in-loop': 'warn',
      'no-console': 'off' // the server logs via console by design
    }
  }
];
