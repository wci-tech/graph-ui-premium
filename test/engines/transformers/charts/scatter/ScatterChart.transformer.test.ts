import { describe, expect, it } from 'vitest';

import {
  transformScatterChartData,
  transformBubbleData,
} from '@/engines/transformers/charts/scatter/ScatterChart.transformer';
import { transformBubbleChartData } from '@/engines/transformers/charts/scatter/BubbleChart.transformer';

describe('Scatter and Bubble transformers', () => {
  const input = (data: unknown[]) => ({ series: [{ label: 'A', data }] });
  it('normalizes scatter tuples and objects and preserves styles', () => {
    const styles = { color: 'red', pointColor: 'blue', pointRadius: 3, borderWidth: 2 };
    expect(
      transformScatterChartData(
        JSON.stringify({
          series: [
            { label: 'A', data: [[1, '2'], { x: 3, y: null }], ...styles },
            { label: 'B', data: [], color: '', pointColor: '' },
          ],
        }),
      ),
    ).toEqual({
      labels: [],
      series: [
        {
          label: 'A',
          data: [
            { x: 1, y: 2 },
            { x: 3, y: 0 },
          ],
          ...styles,
        },
        { label: 'B', data: [] },
      ],
    });
    expect(
      transformScatterChartData(input([{ a: 1, b: null }]), {
        xKey: 'a',
        yKey: 'b',
        defaultValue: 5,
      }).series[0]?.data,
    ).toEqual([{ x: 1, y: 5 }]);
  });
  it('normalizes bubble tuples and objects', () => {
    expect(transformBubbleChartData).toBe(transformBubbleData);
    expect(
      transformBubbleChartData(input([[1, 2, '3'], { x: 4, y: 5, value: null }])).series[0]?.data,
    ).toEqual([
      [1, 2, 3],
      [4, 5, 0],
    ]);
    expect(
      transformBubbleChartData(input([{ a: 1, b: 2, c: null }]), {
        xKey: 'a',
        yKey: 'b',
        valueKey: 'c',
        defaultValue: 7,
      }).series[0]?.data,
    ).toEqual([[1, 2, 7]]);
  });
  it('rejects invalid input, series, points and defaults', () => {
    expect(() => transformScatterChartData('{')).toThrow('Invalid JSON data.');
    for (const value of [null, {}])
      expect(() => transformScatterChartData(value)).toThrow(
        'Chart data must contain a series array.',
      );
    for (const item of [null, {}, { label: 'A' }])
      expect(() => transformScatterChartData({ series: [item] })).toThrow(
        'Invalid chart series at index 0.',
      );
    for (const point of [null, [1]]) {
      expect(() => transformScatterChartData(input([point]))).toThrow(
        'Invalid scatter chart data point.',
      );
      expect(() => transformBubbleChartData(input([point]))).toThrow(
        'Invalid bubble chart data point.',
      );
    }
    expect(() => transformScatterChartData(input([]), { defaultValue: NaN })).toThrow();
    expect(() => transformBubbleChartData(input([]), { defaultValue: Infinity })).toThrow();
  });
});
