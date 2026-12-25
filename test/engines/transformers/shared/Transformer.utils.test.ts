import { describe, expect, it } from 'vitest';

import {
  isRecord,
  parseData,
  resolveNumber,
  resolveLabel,
  getOwnValue,
  assertValidRow,
  assertFiniteDefaultValue,
} from '@/engines/transformers/shared/Transformer.utils';

describe('Transformer utilities', () => {
  it('accepts only plain records', () => {
    for (const value of [{}, Object.create(null)]) expect(isRecord(value)).toBe(true);
    for (const value of [null, 1, [], new Date(), new (class Row {})()])
      expect(isRecord(value)).toBe(false);
  });
  it('parses arrays and JSON and rejects invalid input', () => {
    const rows = [{ a: 1 }];
    expect(parseData(rows)).toBe(rows);
    expect(parseData(JSON.stringify(rows))).toEqual(rows);
    expect(() => parseData('{')).toThrow('Invalid JSON data.');
    for (const value of [{}, '{}', null])
      expect(() => parseData(value)).toThrow('Data must be an array.');
  });
  it('resolves numbers and labels', () => {
    expect(resolveNumber(2)).toBe(2);
    expect(resolveNumber('2.5')).toBe(2.5);
    for (const value of ['', 'bad', 'Infinity', null, NaN, Infinity])
      expect(resolveNumber(value, 7)).toBe(7);
    expect(resolveNumber(null)).toBe(0);
    expect(resolveLabel('A')).toBe('A');
    expect(resolveLabel(2)).toBe('2');
    expect(resolveLabel(null)).toBe('');
  });
  it('reads own properties only and validates rows and defaults', () => {
    expect(getOwnValue({ a: 1 }, 'a')).toBe(1);
    expect(getOwnValue({}, 'toString')).toBeUndefined();
    expect(() => assertValidRow({}, 0)).not.toThrow();
    expect(() => assertValidRow(null, 2)).toThrow('Invalid data at index 2.');
    expect(() => assertFiniteDefaultValue(0)).not.toThrow();
    expect(() => assertFiniteDefaultValue(Infinity)).toThrow(
      'Default value must be a finite number.',
    );
  });
});
