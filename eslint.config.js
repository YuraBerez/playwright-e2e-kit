import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import { e2eLayerRules } from './dist/eslint.js'

export default tseslint.config(
  {
    // Fixture apps have their own dependencies and build output; the e2e run leaves reports.
    ignores: ['dist/**', 'coverage/**', '**/node_modules/**', 'tests/apps/**', '**/test-results/**', '**/playwright-report/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.mjs', 'scripts/**', 'tests/e2e/**'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      // The kit stays project-agnostic: it never reaches outside its own sources.
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['../*', '../../*'], message: 'The kit must not import from outside src/.' }] },
      ],
    },
  },
  {
    // Inside a src/ subfolder `../x` stays in src/ (folder rules: tests/unit/boundaries.test.ts); only `../../` leaves it.
    files: ['src/*/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['../../*'], message: 'The kit must not import from outside src/.' }] },
      ],
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  // The kit's own e2e suite follows the layer rules that it gives to apps. They come from dist/
  // (built by `npm ci` through the prepare script, and by `npm run build`).
  ...e2eLayerRules({ root: 'tests/e2e', name: 'kit-e2e' }),
)
