import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ESLint } from 'eslint';
import { afterAll, describe, expect, it } from 'vitest';

// Task 00.4: project bans from docs/04 §4 and docs/21 §2, enforced through ESLint.
// Type-aware linting only sees files that exist on disk, so each probe is written to a
// gitignored scratch directory inside the TypeScript project and removed afterwards.
const eslint = new ESLint({ cwd: process.cwd() });
const PROBE_ROOT = '.lint-probes';
let counter = 0;

async function ruleIdsFor(code: string, relPath: string): Promise<string[]> {
  counter += 1;
  const filePath = join(PROBE_ROOT, String(counter), relPath);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, code);
  const [result] = await eslint.lintFiles([filePath]);
  return (result?.messages ?? []).map((m) => m.ruleId ?? `fatal: ${m.message}`);
}

afterAll(() => {
  rmSync(PROBE_ROOT, { recursive: true, force: true });
});

const ENGINE_FILE = 'apps/engine/src/probe.ts';

describe('ESLint project bans', () => {
  const banned: [string, string, string][] = [
    ['Date.now()', 'export const t = Date.now();\n', 'no-restricted-properties'],
    ['new Date()', 'export const d = new Date();\n', 'no-restricted-syntax'],
    ['Math.random()', 'export const r = Math.random();\n', 'no-restricted-properties'],
    ['parseFloat', "export const f = parseFloat('1.5');\n", 'no-restricted-globals'],
    [
      'Number.parseFloat',
      "export const f = Number.parseFloat('1.5');\n",
      'no-restricted-properties',
    ],
    [
      'it.skip',
      "import { it } from 'vitest';\nit.skip('x', () => undefined);\n",
      'no-restricted-properties',
    ],
    [
      'describe.skip',
      "import { describe } from 'vitest';\ndescribe.skip('x', () => undefined);\n",
      'no-restricted-properties',
    ],
    [
      '@solana/web3.js import',
      "export { Keypair } from '@solana/web3.js';\n",
      'no-restricted-imports',
    ],
    ['bip39 import', "export * from 'bip39';\n", 'no-restricted-imports'],
    ['ed25519-hd-key import', "export * from 'ed25519-hd-key';\n", 'no-restricted-imports'],
    ['tweetnacl import', "export * from 'tweetnacl';\n", 'no-restricted-imports'],
  ];

  it.each(banned)('rejects %s', async (_name, code, rule) => {
    expect(await ruleIdsFor(code, ENGINE_FILE)).toContain(rule);
  });

  it('rejects dangerouslySetInnerHTML in TSX', async () => {
    const code = 'export const C = () => <div dangerouslySetInnerHTML={{ __html: "x" }} />;\n';
    expect(await ruleIdsFor(code, 'apps/engine/src/probe.tsx')).toContain('no-restricted-syntax');
  });

  it('allows Date in the allowlisted SystemClock file', async () => {
    const code = 'export const now = (): number => Date.now() * 1000;\n';
    const ids = await ruleIdsFor(code, 'packages/core/src/time/system-clock.ts');
    expect(ids).not.toContain('no-restricted-properties');
    expect(ids).not.toContain('no-restricted-syntax');
  });

  it('accepts clean code', async () => {
    expect(await ruleIdsFor('export const x = 1;\n', ENGINE_FILE)).toEqual([]);
  });
});
