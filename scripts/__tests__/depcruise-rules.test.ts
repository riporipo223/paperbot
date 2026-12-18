import { join } from 'node:path';
import { cruise, type IViolation } from 'dependency-cruiser';
import extractDepcruiseConfig from 'dependency-cruiser/config-utl/extract-depcruise-config';
import { beforeAll, describe, expect, it } from 'vitest';

// Task 00.6: module boundary rules from docs/04 §6, checked against a fixture project.
const FIXTURE = join(import.meta.dirname, 'fixtures', 'depcruise');
let violations: IViolation[] = [];

function hits(rule: string, from: string): IViolation[] {
  return violations.filter((v) => v.rule.name === rule && v.from.endsWith(from));
}

beforeAll(async () => {
  const config = await extractDepcruiseConfig(join(process.cwd(), '.dependency-cruiser.cjs'));
  const result = await cruise(['apps'], {
    baseDir: FIXTURE,
    ruleSet: config,
    validate: true,
    tsPreCompilationDeps: true,
  });
  if (typeof result.output === 'string') throw new Error('expected a cruise result object');
  violations = result.output.summary.violations;
});

describe('dependency-cruiser boundary rules', () => {
  it('forbids domain code from importing I/O libraries', () => {
    expect(hits('domain-no-io', 'alpha/domain/uses-pg.ts')).toHaveLength(1);
  });

  it('forbids deep imports into another engine module', () => {
    expect(hits('no-deep-module-imports', 'alpha/deep-import.ts')).toHaveLength(1);
  });

  it('allows imports through a module public index', () => {
    expect(violations.filter((v) => v.from.endsWith('alpha/public-import.ts'))).toEqual([]);
  });

  it('forbids the dashboard from importing engine code', () => {
    expect(hits('dashboard-no-engine-or-db', 'dashboard/src/imports-engine.ts')).toHaveLength(1);
  });
});
