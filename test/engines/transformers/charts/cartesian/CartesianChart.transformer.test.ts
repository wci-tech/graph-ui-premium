import { describe, expect, it } from 'vitest';

import { transformCartesianChartData } from '@/engines/transformers/charts/cartesian/CartesianChart.transformer';
import { transformAreaChartData } from '@/engines/transformers/charts/cartesian/AreaChart.transformer';
import { transformBarChartData } from '@/engines/transformers/charts/cartesian/BarChart.transformer';
import { transformBarLineChartData } from '@/engines/transformers/charts/cartesian/BarLineChart.transformer';
import { transformLineChartData } from '@/engines/transformers/charts/cartesian/LineChart.transformer';
import { transformStackedAreaChartData } from '@/engines/transformers/charts/cartesian/StackedAreaChart.transformer';
import { transformStackedBarChartData } from '@/engines/transformers/charts/cartesian/StackedBarChart.transformer';
import { transformWaterfallChartData } from '@/engines/transformers/charts/cartesian/WaterfallChart.transformer';

describe('CartesianChart transformer', () => {
  it('exposes chart aliases without changing the shared implementation', () => {
    for (const alias of [
      transformAreaChartData,
      transformBarChartData,
      transformBarLineChartData,
      transformLineChartData,
      transformStackedAreaChartData,
      transformStackedBarChartData,
      transformWaterfallChartData,
    ])
      expect(alias).toBe(transformCartesianChartData);
  });
  it('transforms categorical rows', () => {
    expect(
      transformCartesianChartData([{ name: 'A', value: '2' }], {
        labelKey: 'name',
        series: [{ key: 'value', label: 'Sales' }],
      }),
    ).toEqual({ labels: ['A'], series: [{ label: 'Sales', data: [2] }] });
  });
});
