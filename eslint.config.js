// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Project bans (docs/04 §4, docs/21 §2):
 * - no ambient time or randomness (use the injected Clock / Rng),
 * - no float parsing for amounts (use bigint / decimal.js),
 * - no skipped or focused tests,
 * - no signing / key-handling libraries,
 * - no raw HTML injection.
 */
const restrictedProperties = [
  { object: 'Date', property: 'now', message: 'Use the injected Clock (docs/04 §4).' },
  { object: 'Math', property: 'random', message: 'Use the seeded Rng (docs/04 §4).' },
  {
    object: 'Number',
    property: 'parseFloat',
    message: 'No floats for money: use bigint / decimal.js.',
  },
  { object: 'it', property: 'skip', message: 'Skipped tests are banned (docs/23 §6).' },
  { object: 'it', property: 'only', message: 'Focused tests are banned.' },
  { object: 'test', property: 'skip', message: 'Skipped tests are banned (docs/23 §6).' },
  { object: 'test', property: 'only', message: 'Focused tests are banned.' },
  { object: 'describe', property: 'skip', message: 'Skipped tests are banned (docs/23 §6).' },
  { object: 'describe', property: 'only', message: 'Focused tests are banned.' },
];

const restrictedSyntax = [
  {
    selector: "NewExpression[callee.name='Date']",
    message: 'Use the injected Clock (docs/04 §4).',
  },
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message: 'Raw HTML injection is banned (docs/21 §6).',
  },
];

const signingBan = 'Signing / key handling is forbidden in this project stage (docs/21 §2).';
const restrictedImports = {
  paths: [
    { name: '@solana/web3.js', message: signingBan },
    { name: 'bip39', message: signingBan },
    { name: 'ed25519-hd-key', message: signingBan },
    { name: 'tweetnacl', message: signingBan },
  ],
  patterns: [{ group: ['@solana/web3.js/*'], message: signingBan }],
};

export default defineConfig(
  globalIgnores([
    '**/node_modules/**',
    '**/dist/**',
    '**/coverage/**',
    'scripts/__tests__/fixtures/**',
  ]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        projectService: { allowDefaultProject: ['*.js', '*.cjs'] },
        tsconfigRootDir: import.meta.dirname,
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      'no-restricted-properties': ['error', ...restrictedProperties],
      'no-restricted-syntax': ['error', ...restrictedSyntax],
      'no-restricted-globals': [
        'error',
        { name: 'parseFloat', message: 'No floats for money: use bigint / decimal.js.' },
      ],
      'no-restricted-imports': ['error', restrictedImports],
    },
  },
  {
    // The single place allowed to read the wall clock (docs/04 §5).
    files: [
      'packages/core/src/time/system-clock.ts',
      '.lint-probes/*/packages/core/src/time/system-clock.ts',
    ],
    rules: { 'no-restricted-properties': 'off', 'no-restricted-syntax': 'off' },
  },
  {
    files: ['**/*.js', '**/*.cjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
);
