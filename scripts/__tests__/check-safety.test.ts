import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scan } from '../check-safety.js';

// Task 00.5 / FR-SAF-003: the static scan that keeps signing and key material out of the code.
const FIXTURES = join(import.meta.dirname, 'fixtures');
const opts = { extensions: ['.txt', '.json'], allowlist: [] };

describe('safety scanner', () => {
  it('reports exactly one violation per banned fixture file', () => {
    const dir = join(FIXTURES, 'banned');
    const files = readdirSync(dir).sort();
    expect(files.length).toBe(11);
    const violations = scan([dir], { ...opts, root: dir });
    for (const file of files) {
      const hits = violations.filter((v) => v.file === file);
      expect(hits, `${file}: ${JSON.stringify(hits)}`).toHaveLength(1);
    }
  });

  it('reports file:line for content violations', () => {
    const dir = join(FIXTURES, 'banned');
    const [hit] = scan([dir], { ...opts, root: dir }).filter((v) => v.file === 'keypair.ts.txt');
    expect(hit).toMatchObject({ file: 'keypair.ts.txt', line: 1, rule: 'keypair' });
  });

  it('reports nothing for clean code', () => {
    const dir = join(FIXTURES, 'clean');
    expect(scan([dir], { ...opts, root: dir })).toEqual([]);
  });

  it('skips allowlisted files', () => {
    const dir = join(FIXTURES, 'banned');
    const violations = scan([dir], { ...opts, root: dir, allowlist: ['keypair.ts.txt'] });
    expect(violations.some((v) => v.file === 'keypair.ts.txt')).toBe(false);
  });
});
