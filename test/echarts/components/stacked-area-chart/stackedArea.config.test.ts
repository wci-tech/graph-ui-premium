import { expect, it } from 'vitest';
import { getStackedAreaConfig } from '@/components/echarts/components/stacked-area-chart/stackedArea.config';
import type { StackedAreaChartDefinition } from '@/components/echarts/components/stacked-area-chart/base/BaseStackedAreaChart.utils';
const colors = {
  series: ['#123456'],
  axisText: 'black',
  axisLine: 'black',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
const definition: StackedAreaChartDefinition = {
  type: 'stacked-area',
  labels: ['A'],
  appearance: 'smooth',
  stackedAreaChartColors: colors,
  series: [
    { label: 'A', data: [1], color: '#123456', pointColor: '#123456' },
    {
      label: 'B',
      data: [2],
      color: '#123456',
      pointColor: '#123456',
      pointRadius: 0,
      pointHoverRadius: 0,
      borderWidth: 2,
      tension: 0,
    },
    {
      label: 'C',
      data: [3],
      color: '#123456',
      pointColor: '#123456',
      pointRadius: 3,
      pointHoverRadius: 3,
    },
  ],
};
it('creates stacked series and handles opacity', () => {
  expect(
    getStackedAreaConfig({ ...definition, stackedAreaChartColors: { ...colors, series: [] } }),
  ).toEqual({});
  expect(getStackedAreaConfig(definition).series).toHaveLength(3);
  for (const fillOpacity of [0, 0.5, -1, 2, NaN])
    expect(
      getStackedAreaConfig({
        ...definition,
        appearance: 'basic',
        fillOpacity,
        chartBackground: 'white',
      }),
    ).toMatchObject({ backgroundColor: 'white' });
});
it('formats escaped tooltip and totals', () => {
  const result = getStackedAreaConfig(definition);
  const formatter = (result.tooltip as { formatter: (params: unknown) => string }).formatter;
  expect(
    formatter([{ name: '<&>"\'', seriesName: 'A', marker: '*', value: 2 }, { value: 'x' }, {}]),
  ).toContain('Total: 2');
  expect(formatter({ value: 3 })).toContain('Total: 3');
  expect(formatter([])).toContain('Total: 0');
});
