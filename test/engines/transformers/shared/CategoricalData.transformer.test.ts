import { describe, expect, it } from 'vitest';

import { transformCategoricalChartData as transform } from '@/engines/transformers/shared/CategoricalData.transformer';

describe('Categorical transformer', () => {
  const config = {
    labelKey: 'name',
    series: [
      { key: 'v', label: 'A', color: 'red' },
      { key: 'w', label: 'B' },
    ],
  };
  it('maps multiple series and applies defaults', () => {
    const rows = [
      { name: 1, v: '3', w: 4 },
      { name: 'B', v: null },
    ];
    expect(transform(JSON.stringify(rows), config)).toEqual({
      labels: ['1', 'B'],
      series: [
        { label: 'A', color: 'red', data: [3, 0] },
        { label: 'B', data: [4, 0] },
      ],
    });
    expect(transform(rows, { ...config, defaultValue: 9 }).series[0]?.data).toEqual([3, 9]);
    expect(transform([], config).labels).toEqual([]);
  });
  it('rejects invalid rows and defaults', () => {
    expect(() => transform([null], config)).toThrow('Invalid data at index 0.');
    expect(() => transform([], { ...config, defaultValue: NaN })).toThrow(
      'Default value must be a finite number.',
    );
  });
});
