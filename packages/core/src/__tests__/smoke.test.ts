import { describe, expect, it } from 'vitest';
import { VERSION } from '../index.js';

describe('package skeleton (Task 00.1)', () => {
  it('exports a VERSION string', () => {
    expect(typeof VERSION).toBe('string');
  });
});
