import { expect, it } from 'vitest';
import { getStackedBarConfig } from '@/components/echarts/components/stacked-bar-chart/stackedBar.config';
import type { StackedBarChartDefinition } from '@/components/echarts/components/stacked-bar-chart/base/BaseStackedBarChart.utils';
const definition: StackedBarChartDefinition = {
  type: 'stacked-bar',
  labels: ['Jan'],
  series: [
    { label: 'A', data: [1], color: 'red', labelColor: 'white' },
    { label: 'B', data: [2], color: 'blue', labelColor: 'white', borderRadius: 4 },
  ],
  horizontal: false,
  stackId: 'stack',
  showLegend: true,
  showDataLabels: true,
  boldLabels: false,
  boldLegends: false,
  maxBarWidth: 30,
  stackedBarChartColors: {
    series: ['red', 'blue'],
    axisText: 'black',
    axisLine: 'black',
    grid: 'gray',
    tooltipBackground: 'white',
    tooltipText: 'black',
    tooltipBorder: 'gray',
  },
};
it('builds native options and formats tooltip', () => {
  const result = getStackedBarConfig(definition);
  expect(result.xAxis).toMatchObject({ type: 'category' });
  expect(
    getStackedBarConfig({
      ...definition,
      horizontal: true,
      barWidth: 20,
      chartBackground: 'red',
      showLegend: false,
      boldLabels: true,
      boldLegends: true,
    }).xAxis,
  ).toMatchObject({ type: 'value' });
  const formatter = (result.tooltip as unknown as { formatter: (value: unknown) => string })
    .formatter;
  expect(
    formatter([{ name: '<Jan>', seriesName: 'A&', value: 2, marker: '' }, { value: null }]),
  ).toContain('Total: 2');
  expect(formatter({})).toContain('Total: 0');
  expect(formatter([])).toContain('Total: 0');
});
