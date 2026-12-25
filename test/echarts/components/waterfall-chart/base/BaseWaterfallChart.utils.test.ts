import { expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { WaterfallChartOptions } from '@/components/echarts/components/waterfall-chart/WaterfallChart.types';
import {
  resolveWaterfallChartColors,
  createWaterfallChartDefinition,
  mergeWaterfallChartOptions,
} from '@/components/echarts/components/waterfall-chart/base/BaseWaterfallChart.utils';
const element = document.createElement('div');
for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
  element.style.setProperty(key, '#123456');
element.style.setProperty('--nested', 'var(--missing, red)');
const colors = {
  series: ['green', 'red', 'blue'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
const labels = ['Opening', 'Gain', 'Loss', 'Total'];
const data = [10, 5, -3, 12];
it('resolves defaults, overrides and CSS fallbacks', () => {
  expect(resolveWaterfallChartColors(element).series).toEqual(
    CHART_COLOR_VARIABLES.map(() => '#123456'),
  );
  expect(resolveWaterfallChartColors(element, { series: [] }).series.length).toBe(
    CHART_COLOR_VARIABLES.length,
  );
  expect(resolveWaterfallChartColors(element, colors)).toEqual(colors);
  expect(
    resolveWaterfallChartColors(element, {
      ...colors,
      series: [' var(--nested) ', 'var(--missing, blue)'],
    }).series,
  ).toEqual(['red', 'blue']);
  expect(() =>
    resolveWaterfallChartColors(element, { ...colors, series: ['var(--absent)'] }),
  ).toThrow('Unable to resolve');
  expect(() => resolveWaterfallChartColors(document.createElement('div'))).toThrow(
    'Missing required',
  );
  const original = String.prototype.match;
  const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
    this: string,
    pattern,
  ) {
    if (String(this) === 'var(--capture)' && pattern instanceof RegExp) return ['var(--capture)'];
    return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
  });
  try {
    expect(
      resolveWaterfallChartColors(element, { ...colors, series: ['var(--capture)'] }).series,
    ).toEqual(['var(--capture)']);
  } finally {
    spy.mockRestore();
  }
});
it('builds signed points and resolves sizing and palette', () => {
  const build = (series: string[], options?: WaterfallChartOptions, values = data) =>
    createWaterfallChartDefinition({
      element,
      data: { labels, data: values },
      colors: { ...colors, series },
      ...(options ? { options } : {}),
    });
  expect(
    build(colors.series, {
      totalIndices: [0, 3, -1, 99, 1.5],
      barWidth: 20,
      chartBackground: 'var(--nested)',
      showLegend: true,
      showDataLabels: false,
      boldLabels: true,
      boldLegends: true,
    }).points.map((p) => [p.start, p.end, p.color]),
  ).toEqual([
    [0, 10, 'blue'],
    [10, 15, 'green'],
    [15, 12, 'red'],
    [0, 12, 'blue'],
  ]);
  expect(build(['blue'], { barMaxWidth: 30 }).barMaxWidth).toBe(30);
  expect(build(['blue'], undefined, []).points).toEqual([]);
  expect(build(['blue', 'yellow', 'green', 'gray', 'red']).points[1]?.color).toBe('green');
  expect(() => build([])).toThrow('At least one series color');
});
it('merges native options, series and tooltip conditions', () => {
  const generated = {
    series: [
      { type: 'bar' as const, id: 'helper' },
      { type: 'bar' as const, id: 'value' },
    ],
    tooltip: { trigger: 'axis' as const },
    legend: { show: false },
    xAxis: {},
    yAxis: {},
  };
  expect(mergeWaterfallChartOptions(generated)).toMatchObject({
    series: generated.series,
    tooltip: { axisPointer: { show: false } },
  });
  expect(
    mergeWaterfallChartOptions(generated, {
      crosshair: true,
      showLegend: true,
      height: 300,
      series: { type: 'bar', barWidth: 20 },
    }),
  ).toMatchObject({
    height: 300,
    legend: { show: true },
    tooltip: { trigger: 'axis', axisPointer: { show: true, type: 'cross' } },
    series: [{ id: 'helper' }, { id: 'value', barWidth: 20 }],
  });
  for (const tooltip of [
    { show: false },
    { trigger: 'none' as const },
    { axisPointer: { show: false, snap: false } },
    { trigger: 'item' as const },
  ]) {
    const result = mergeWaterfallChartOptions(generated, { crosshair: true, tooltip });
    expect(result.tooltip).toBeDefined();
  }
  expect(
    mergeWaterfallChartOptions(generated, {
      legend: [{ show: false }, { show: true }],
      tooltip: [{ trigger: 'item' }, { trigger: 'none' }],
      grid: [{}],
      xAxis: [{}, {}],
      yAxis: [{}, {}],
      series: [
        { type: 'bar', id: 'value', barWidth: 10 },
        { type: 'bar', id: 'extra' },
      ],
    }),
  ).toMatchObject({ series: [{ id: 'helper' }, { id: 'value', barWidth: 10 }, { id: 'extra' }] });
  expect(
    mergeWaterfallChartOptions(generated, { series: [{ type: 'bar' }, { type: 'bar' }] }).series,
  ).toHaveLength(2);
});
