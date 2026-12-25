import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveStackedBarChartColors,
  createStackedBarChartDefinition,
  mergeStackedBarChartOptions,
} from '@/components/echarts/components/stacked-bar-chart/base/BaseStackedBarChart.utils';
const setup = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
  element.style.setProperty('--nested', 'var(--missing, red)');
  return { element, colors: resolveStackedBarChartColors(element) };
};
describe('colors', () => {
  it('resolves defaults and overrides', () => {
    const { element, colors } = setup();
    expect(resolveStackedBarChartColors(element, { series: [] })).toEqual(colors);
    expect(
      resolveStackedBarChartColors(element, { ...colors, series: [' var(--nested) ', 'blue'] })
        .series,
    ).toEqual(['red', 'blue']);
    expect(() =>
      resolveStackedBarChartColors(element, { ...colors, series: ['var(--absent)'] }),
    ).toThrow('Unable to resolve');
    expect(() => resolveStackedBarChartColors(document.createElement('div'))).toThrow(
      'Missing required',
    );
  });
  it('handles absent regex capture', () => {
    const { element, colors } = setup();
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      return String(this) === 'var(--special)'
        ? ['var(--special)']
        : (Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null);
    });
    try {
      expect(
        resolveStackedBarChartColors(element, { ...colors, series: ['var(--special)'] }).series,
      ).toEqual(['var(--special)']);
    } finally {
      spy.mockRestore();
    }
  });
});
it('creates definitions and merges native options', () => {
  const { element, colors } = setup();
  const input = {
    element,
    colors,
    data: {
      labels: ['Jan'],
      series: [
        { label: 'A', data: [1], color: 'red' },
        { label: 'B', data: [2] },
      ],
    },
    resolveLabelColor: () => 'white',
  };
  expect(createStackedBarChartDefinition(input).series[0]).toMatchObject({
    color: 'red',
    labelColor: 'white',
  });
  expect(
    createStackedBarChartDefinition({
      ...input,
      options: {
        horizontal: true,
        barWidth: 20,
        maxBarWidth: 10,
        stackId: 'custom',
        showLegend: false,
        showDataLabels: false,
        boldLabels: true,
        boldLegends: true,
        chartBackground: 'red',
      },
    }),
  ).toMatchObject({ horizontal: true, maxBarWidth: 10, barWidth: 20, chartBackground: 'red' });
  expect(createStackedBarChartDefinition({ ...input, options: { barWidth: 20 } }).maxBarWidth).toBe(
    20,
  );
  expect(() =>
    createStackedBarChartDefinition({ ...input, colors: { ...colors, series: [] } }),
  ).toThrow('At least one');
  const generated = {
    series: [{ type: 'bar' as const, data: [1] }, { type: 'bar' as const }],
    tooltip: { trigger: 'axis' as const },
    legend: { show: true },
  };
  expect(mergeStackedBarChartOptions(generated).series).toEqual(generated.series);
  type Options = NonNullable<Parameters<typeof mergeStackedBarChartOptions>[1]>;
  for (const options of [
    { crosshair: true },
    { crosshair: true, tooltip: { show: false } },
    { crosshair: true, tooltip: { trigger: 'none' } },
    { crosshair: true, tooltip: { axisPointer: { show: false } } },
    { tooltip: { trigger: 'item' } },
    {
      legend: [{ show: false }, { show: true }],
      tooltip: [{}],
      grid: [{}],
      xAxis: [{}, {}],
      yAxis: [{}, {}],
      series: [{ data: [2] }],
    },
    { showLegend: false, height: 300, series: { type: 'bar' } },
    { series: [{}, {}] },
  ])
    expect(mergeStackedBarChartOptions(generated, options as Options)).toBeDefined();
  expect(
    mergeStackedBarChartOptions({ series: { type: 'bar' } }, { series: { type: 'bar' } }).series,
  ).toBeDefined();
});
