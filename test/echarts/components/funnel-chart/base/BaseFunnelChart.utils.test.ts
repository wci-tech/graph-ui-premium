import { expect, it } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveFunnelChartColors,
  createFunnelChartDefinition,
  mergeFunnelChartOptions,
} from '@/components/echarts/components/funnel-chart/base/BaseFunnelChart.utils';
const setup = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
  element.style.setProperty('--nested', 'var(--missing, red)');
  return element;
};
const resolveLabelColor = () => 'white';
it('resolves defaults, overrides and missing variables', () => {
  const element = setup();
  expect(resolveFunnelChartColors(element).series).toEqual(
    CHART_COLOR_VARIABLES.map(() => '#123456'),
  );
  expect(resolveFunnelChartColors(element, { series: [] }).series).toHaveLength(
    CHART_COLOR_VARIABLES.length,
  );
  expect(
    resolveFunnelChartColors(element, {
      series: [' var(--nested) '],
      axisText: 'red',
      axisLine: 'blue',
      grid: 'green',
      tooltipBackground: 'black',
      tooltipText: 'white',
      tooltipBorder: 'gray',
    }),
  ).toMatchObject({
    series: ['red'],
    axisText: 'red',
    axisLine: 'blue',
    grid: 'green',
    tooltipBackground: 'black',
    tooltipText: 'white',
    tooltipBorder: 'gray',
  });
  expect(() => resolveFunnelChartColors(element, { series: ['var(--absent)'] })).toThrow(
    'Unable to resolve',
  );
  expect(() => resolveFunnelChartColors(document.createElement('div'))).toThrow(
    'Missing required CSS variable',
  );
});
it('creates stage colors and merges native options', () => {
  const element = setup();
  const colors = resolveFunnelChartColors(element);
  const input = {
    element,
    colors,
    resolveLabelColor,
    data: {
      labels: ['A', 'B'],
      series: [{ label: 'Sales', data: [10, 5], colors: ['red'], color: 'blue' }],
    },
  };
  expect(createFunnelChartDefinition(input)).toMatchObject({
    horizontal: false,
    series: [{ colors: ['red', 'blue'], labelColors: ['white', 'white'] }],
  });
  expect(
    createFunnelChartDefinition({
      ...input,
      options: { horizontal: true, chartBackground: 'red', showLegend: false, align: 'left' },
    }),
  ).toMatchObject({
    horizontal: true,
    chartBackground: 'red',
    showLegend: false,
    funnelAlign: 'left',
  });
  const generated = {
    series: [
      {
        type: 'funnel' as const,
        data: [{ value: 1, itemStyle: { color: 'red' }, label: { color: 'white' } }, 2],
      },
    ],
    legend: { show: true },
    tooltip: { trigger: 'item' as const },
  };
  expect(mergeFunnelChartOptions(generated)).toMatchObject({ legend: { show: true } });
  expect(
    mergeFunnelChartOptions(generated, {
      showLegend: false,
      series: [{ type: 'funnel', itemStyle: { color: 'blue' }, label: { color: 'black' } }],
      tooltip: [{ show: false }],
      legend: [{ show: true }],
    }),
  ).toMatchObject({
    legend: [{ show: false }],
    series: [{ data: [{ itemStyle: {}, label: {} }, 2] }],
    tooltip: [{ show: false }],
  });
  expect(mergeFunnelChartOptions({})).toMatchObject({ series: [] });
});
