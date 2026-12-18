import { describe, expectTypeOf, it } from 'vitest';

// Task 00.2: guards that the strict compiler flags from docs/04 §4 stay enabled.
describe('strict compiler flags', () => {
  it('noUncheckedIndexedAccess: array index may be undefined', () => {
    const xs: number[] = [1, 2, 3];
    expectTypeOf(xs[0]).toEqualTypeOf<number | undefined>();
  });

  it('noUncheckedIndexedAccess: record lookup may be undefined', () => {
    const m: Record<string, string> = {};
    expectTypeOf(m['k']).toEqualTypeOf<string | undefined>();
  });
});
