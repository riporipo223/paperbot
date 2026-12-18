/**
 * Config immutability check (docs/26 §5).
 *
 * Strategy config files are immutable once merged: a run may have used them, and changing
 * one would break reproducibility. A change must be a new version file instead. This script
 * fails if a branch modifies, deletes or renames an existing file under config/strategies/.
 *
 * Usage (CI): node scripts/check-config-immutability.ts [baseRef]   (default: origin/main)
 */
import { execFileSync } from 'node:child_process';

const STRATEGY_DIR = 'config/strategies/';

export interface NameStatusEntry {
  /** First letter of git's status code: A, M, D, R, C, T, ... */
  status: string;
  /** One path, or [old, new] for renames and copies. */
  paths: string[];
}

export function parseNameStatus(output: string): NameStatusEntry[] {
  return output
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const [code = '', ...paths] = line.split('\t');
      return { status: code.charAt(0), paths };
    });
}

/** Returns a human-readable line per violation; empty when the change set is allowed. */
export function findImmutabilityViolations(entries: NameStatusEntry[]): string[] {
  const violations: string[] = [];
  for (const { status, paths } of entries) {
    // A copy (C) leaves its source untouched; only the destination counts, like an addition.
    if (status === 'A' || status === 'C') continue;
    // For renames the old path disappears; for M/D/T the single path is changed.
    const touched = paths[0];
    if (touched?.startsWith(STRATEGY_DIR)) violations.push(`${status} ${paths.join(' -> ')}`);
  }
  return violations;
}

if (import.meta.main) {
  const base = process.argv[2] ?? 'origin/main';
  const output = execFileSync('git', ['diff', '--name-status', '-M', `${base}...HEAD`], {
    encoding: 'utf8',
  });
  const violations = findImmutabilityViolations(parseNameStatus(output));
  if (violations.length > 0) {
    for (const v of violations) console.error(v);
    console.error(
      '\nStrategy configs are immutable once merged. Add a new version file instead (docs/26 §5).',
    );
    process.exit(1);
  }
  console.log(`config immutability check passed (base: ${base}).`);
}
