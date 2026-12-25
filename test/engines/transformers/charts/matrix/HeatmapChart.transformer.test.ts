import { describe, expect, it } from 'vitest';

import { transformHeatmapChartData as transform } from '@/engines/transformers/charts/matrix/HeatmapChart.transformer';

describe('Heatmap transformer', () => {
  it('deduplicates labels and normalizes cells', () => {
    expect(
      transform(
        [
          { x: 'A', y: 1, v: '2', color: 'red' },
          { x: 'A', y: 2, v: null, color: '' },
          { x: 'B', y: 3, v: 4 },
        ],
        { label: 'Heat' },
      ),
    ).toEqual({
      labels: ['A', 'B'],
      series: [
        {
          label: 'Heat',
          data: [
            { x: 'A', y: '1', v: 2, color: 'red' },
            { x: 'A', y: '2', v: 0 },
            { x: 'B', y: '3', v: 4 },
          ],
        },
      ],
    });
  });
  it('supports custom mappings and fallback', () => {
    expect(
      transform('[{"day":"A","hour":1,"amount":"bad","shade":"blue"}]', {
        label: 'Heat',
        xKey: 'day',
        yKey: 'hour',
        valueKey: 'amount',
        colorKey: 'shade',
        defaultValue: 5,
      }).series[0]?.data,
    ).toEqual([{ x: 'A', y: '1', v: 5, color: 'blue' }]);
    expect(() => transform([], { label: 'Heat', defaultValue: NaN })).toThrow();
  });
});
