import { describe, expect, it } from 'vitest';
import { VERSION } from '../main.js';

describe('engine skeleton (Task 00.1)', () => {
  it('exports a VERSION string', () => {
    expect(typeof VERSION).toBe('string');
  });
});
