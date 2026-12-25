import { describe, expect, it } from 'vitest';

import { transformSunburstChartData as transform } from '@/engines/transformers/charts/hierarchical/SunburstChart.transformer';

describe('Sunburst transformer', () => {
  it('normalizes recursive nodes and optional values and colors', () => {
    expect(
      transform(
        [
          {
            name: 'Parent',
            children: [
              { name: 'A', value: '2', color: 'red' },
              { name: 'B', value: null, color: '' },
              { name: 'C', color: 1 },
            ],
          },
          { name: 'Explicit', value: 8, children: [{ name: 'Leaf' }] },
          { name: 'Empty', children: [] },
        ],
        { label: 'Tree' },
      ),
    ).toEqual({
      labels: [],
      series: [
        {
          label: 'Tree',
          data: [
            {
              name: 'Parent',
              children: [
                { name: 'A', value: 2, color: 'red' },
                { name: 'B', value: 0 },
                { name: 'C', value: 0 },
              ],
            },
            { name: 'Explicit', value: 8, children: [{ name: 'Leaf', value: 0 }] },
            { name: 'Empty', value: 0 },
          ],
        },
      ],
    });
  });
  it('supports custom mappings and fallback', () => {
    expect(
      transform('[{"title":"A","amount":"bad","shade":"blue","items":[]}]', {
        label: 'Tree',
        nameKey: 'title',
        valueKey: 'amount',
        colorKey: 'shade',
        childrenKey: 'items',
        defaultValue: 5,
      }).series[0]?.data,
    ).toEqual([{ name: 'A', value: 5, color: 'blue' }]);
    expect(() => transform([], { label: 'Tree', defaultValue: Infinity })).toThrow();
    expect(() => transform([{ children: [null] }], { label: 'Tree' })).toThrow();
  });
});
