import { expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveStackedAreaChartColors,
  createStackedAreaChartDefinition,
  mergeStackedAreaChartOptions,
} from '@/components/echarts/components/stacked-area-chart/base/BaseStackedAreaChart.utils';
import type { StackedAreaChartOptions } from '@/components/echarts/components/stacked-area-chart/StackedAreaChart.types';
const setup = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
  element.style.setProperty('--nested', 'var(--missing, red)');
  return { element, colors: resolveStackedAreaChartColors(element) };
};
it('resolves tokens and overrides', () => {
  const { element, colors } = setup();
  expect(colors.series).toEqual(CHART_COLOR_VARIABLES.map(() => '#123456'));
  expect(resolveStackedAreaChartColors(element, { series: [] })).toEqual(colors);
  expect(
    resolveStackedAreaChartColors(element, { ...colors, series: [' var(--nested) ', 'blue'] })
      .series,
  ).toEqual(['red', 'blue']);
  expect(() => resolveStackedAreaChartColors(element, { series: ['var(--absent)'] })).toThrow(
    'Unable to resolve',
  );
  expect(() => resolveStackedAreaChartColors(document.createElement('div'))).toThrow(
    'Missing required',
  );
  const original = String.prototype.match;
  const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
    this: string,
    pattern,
  ) {
    if (String(this) === 'var(--special)' && pattern instanceof RegExp) return ['var(--special)'];
    return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
  });
  try {
    expect(
      resolveStackedAreaChartColors(element, { ...colors, series: ['var(--special)'] }).series,
    ).toEqual(['var(--special)']);
  } finally {
    spy.mockRestore();
  }
});
it('normalizes series and background', () => {
  const { element, colors } = setup();
  const input = {
    element,
    colors,
    appearance: 'smooth' as const,
    data: {
      labels: ['A'],
      series: [
        { label: 'A', data: [1] },
        { label: 'B', data: [2], color: 'red', pointColor: 'blue' },
      ],
    },
  };
  expect(createStackedAreaChartDefinition(input).series).toMatchObject([
    { color: colors.series[0], pointColor: colors.series[0] },
    { color: 'red', pointColor: 'blue' },
  ]);
  expect(
    createStackedAreaChartDefinition({
      ...input,
      options: { fillOpacity: 0, chartBackground: 'var(--nested)' },
    }),
  ).toMatchObject({ fillOpacity: 0, chartBackground: 'red' });
  expect(() =>
    createStackedAreaChartDefinition({ ...input, colors: { ...colors, series: [] } }),
  ).toThrow('At least one series color');
});
it('merges native series, axes, legend and tooltip', () => {
  const generated = {
    series: [
      { type: 'line' as const, data: [1], lineStyle: { width: 2 } },
      { type: 'line' as const, data: [2] },
    ],
    legend: { show: true },
    tooltip: { trigger: 'axis' as const },
    xAxis: { type: 'category' as const },
    yAxis: { type: 'value' as const },
  };
  expect(mergeStackedAreaChartOptions(generated).series).toEqual(generated.series);
  for (const options of [
    { crosshair: true },
    { crosshair: true, tooltip: { show: false } },
    { crosshair: true, tooltip: { trigger: 'none' } },
    { crosshair: true, tooltip: { axisPointer: { show: false } } },
    { tooltip: { trigger: 'item' } },
    { tooltip: { trigger: 'axis' } },
    { tooltip: { trigger: 'none' } },
    {
      legend: [{ show: false }, { show: true }],
      tooltip: [{}, { axisPointer: { snap: false } }],
      grid: [{}],
      xAxis: [{}, {}],
      yAxis: [{}, {}],
      boldLabels: false,
      boldLegends: false,
    },
    {
      showLegend: false,
      boldLabels: true,
      boldLegends: true,
      height: 300,
      series: [{ type: 'line', lineStyle: { width: 5 } }],
    },
    { series: [{ type: 'bar' }, { type: 'line' }, { type: 'line' }] },
    { series: { type: 'line' } },
  ]) {
    expect(
      mergeStackedAreaChartOptions(generated, options as StackedAreaChartOptions),
    ).toHaveProperty('tooltip');
  }
  expect(mergeStackedAreaChartOptions({}, { series: { type: 'line' } }).series).toEqual([
    { type: 'line' },
  ]);
  expect(
    mergeStackedAreaChartOptions({ series: { type: 'line' } }, { series: { type: 'line' } }).series,
  ).toHaveLength(1);
  expect(mergeStackedAreaChartOptions({}).series).toBeUndefined();
});
