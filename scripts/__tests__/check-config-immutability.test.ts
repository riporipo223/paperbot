import { describe, expect, it } from 'vitest';
import { findImmutabilityViolations, parseNameStatus } from '../check-config-immutability.js';

// Task 00.7 / docs/26 §5: merged strategy configs may only be added, never changed or removed.
describe('config immutability check', () => {
  it('parses git --name-status output, including renames', () => {
    expect(
      parseNameStatus('A\tconfig/strategies/x/0.1.1.yaml\nR087\told.yaml\tnew.yaml\n'),
    ).toEqual([
      { status: 'A', paths: ['config/strategies/x/0.1.1.yaml'] },
      { status: 'R', paths: ['old.yaml', 'new.yaml'] },
    ]);
  });

  it('fails when an existing strategy config is modified', () => {
    const v = findImmutabilityViolations(parseNameStatus('M\tconfig/strategies/x/0.1.0.yaml\n'));
    expect(v).toEqual(['M config/strategies/x/0.1.0.yaml']);
  });

  it('fails when a strategy config is deleted or renamed away', () => {
    const v = findImmutabilityViolations(
      parseNameStatus(
        'D\tconfig/strategies/x/0.1.0.yaml\nR100\tconfig/strategies/x/a.yaml\tconfig/b.yaml\n',
      ),
    );
    expect(v).toHaveLength(2);
  });

  it('passes when a new strategy config is added', () => {
    expect(
      findImmutabilityViolations(parseNameStatus('A\tconfig/strategies/x/0.1.1.yaml\n')),
    ).toEqual([]);
  });

  it('ignores files outside config/strategies', () => {
    expect(
      findImmutabilityViolations(parseNameStatus('M\tconfig/base.yaml\nD\tdocs/x.md\n')),
    ).toEqual([]);
  });
});
