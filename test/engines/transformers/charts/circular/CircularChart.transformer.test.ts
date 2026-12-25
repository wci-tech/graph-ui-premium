import { describe, expect, it } from 'vitest';

import { transformCircularChartData } from '@/engines/transformers/charts/circular/CircularChart.transformer';
import { transformDoughnutChartData } from '@/engines/transformers/charts/circular/DoughnutChart.transformer';
import { transformPieChartData } from '@/engines/transformers/charts/circular/PieChart.transformer';

describe('CircularChart transformer', () => {
  it('exposes chart aliases without changing the shared implementation', () => {
    for (const alias of [transformDoughnutChartData, transformPieChartData])
      expect(alias).toBe(transformCircularChartData);
  });
  it('transforms categorical rows', () => {
    expect(
      transformCircularChartData([{ name: 'A', value: '2' }], {
        labelKey: 'name',
        series: [{ key: 'value', label: 'Sales' }],
      }),
    ).toEqual({ labels: ['A'], series: [{ label: 'Sales', data: [2] }] });
  });
});
