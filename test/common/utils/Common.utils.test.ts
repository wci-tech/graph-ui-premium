import { describe, expect, it } from 'vitest';

import { isRecord, isStringArray, isNumberArray } from '@/common/utils/Common.utils';

describe('Common utilities', () => {
  describe('isRecord', () => {
    it.each([{}, { name: 'Chart' }, { value: 10 }, new Date()])(
      'returns true for object values',
      (value) => {
        expect(isRecord(value)).toBe(true);
      },
    );

    it.each([
      { value: undefined },
      { value: null },
      { value: [] },
      { value: [1, 2] },
      { value: 'text' },
      { value: 10 },
      { value: true },
      { value: () => undefined },
    ])('returns false for non-record values', ({ value }) => {
      expect(isRecord(value)).toBe(false);
    });
  });

  describe('isStringArray', () => {
    it('accepts arrays containing only strings', () => {
      expect(isStringArray(['Jan', 'Feb'])).toBe(true);
      expect(isStringArray([''])).toBe(true);
      expect(isStringArray([])).toBe(true);
    });

    it.each([
      { value: undefined },
      { value: null },
      { value: 'Jan' },
      { value: {} },
      { value: 10 },
      { value: [1, 2] },
      { value: ['Jan', 10] },
      { value: ['Jan', null] },
    ])('rejects invalid string arrays', ({ value }) => {
      expect(isStringArray(value)).toBe(false);
    });
  });

  describe('isNumberArray', () => {
    it('accepts arrays containing only numbers', () => {
      expect(isNumberArray([1, 2, 3])).toBe(true);
      expect(isNumberArray([0, -1, 1.5])).toBe(true);
      expect(isNumberArray([NaN, Infinity])).toBe(true);
      expect(isNumberArray([])).toBe(true);
    });

    it.each([
      { value: undefined },
      { value: null },
      { value: 10 },
      { value: {} },
      { value: '10' },
      { value: ['1', '2'] },
      { value: [1, '2'] },
      { value: [1, null] },
    ])('rejects invalid number arrays', ({ value }) => {
      expect(isNumberArray(value)).toBe(false);
    });
  });
});
