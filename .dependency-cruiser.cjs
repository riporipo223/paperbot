/**
 * Module boundary rules (docs/04 §6). Later phases add rules as modules appear.
 * @type {import('dependency-cruiser').IConfiguration}
 */
module.exports = {
  forbidden: [
    {
      name: 'domain-no-io',
      comment:
        'domain/ folders are pure: no database, network, AI or Solana libraries (docs/04 §3, §6).',
      severity: 'error',
      from: { path: '(^|/)domain/' },
      to: {
        path: [
          '^(pg|ws|undici|fastify|@anthropic-ai/sdk|@solana/)',
          '(^|/)node_modules/(pg|ws|undici|fastify|@anthropic-ai/sdk|@solana/)',
        ],
      },
    },
    {
      name: 'no-deep-module-imports',
      comment:
        'Engine modules import each other only through modules/<name>/index.ts (docs/04 §3).',
      severity: 'error',
      from: { path: '(^|/)apps/engine/src/modules/([^/]+)/' },
      to: {
        path: '(^|/)apps/engine/src/modules/[^/]+/.+',
        pathNot: [
          '(^|/)apps/engine/src/modules/$2/',
          '(^|/)apps/engine/src/modules/[^/]+/index\\.ts$',
        ],
      },
    },
    {
      name: 'dashboard-no-engine-or-db',
      comment: 'The dashboard talks to the engine only through the API (docs/04 §6, ADR-0011).',
      severity: 'error',
      from: { path: '(^|/)apps/dashboard/' },
      to: { path: ['(^|/)apps/engine/', '(^|/)packages/db/', '^@paperbot/(engine|db)$'] },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['(^|/)__tests__/fixtures/', '(^|/)\\.lint-probes/'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
    },
  },
};
