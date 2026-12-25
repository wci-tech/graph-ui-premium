import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveScatterLineChartColors,
  createScatterLineChartDefinition,
  mergeScatterLineChartOptions,
} from '@/components/echarts/components/scatter-line-chart/base/BaseScatterLineChart.utils';
import type { ScatterLineChartOptions } from '@/components/echarts/components/scatter-line-chart/ScatterLineChart.types';
const element = document.createElement('div');
const colors = {
  series: ['red'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
beforeEach(() => {
  document.body.append(element);
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
  element.style.setProperty('--nested', 'var(--missing, red)');
  vi.spyOn(globalThis, 'getComputedStyle').mockImplementation(
    () =>
      ({
        getPropertyValue: (key: string) => element.style.getPropertyValue(key),
      }) as CSSStyleDeclaration,
  );
});
afterEach(() => {
  element.remove();
  element.removeAttribute('style');
  vi.restoreAllMocks();
});
it('resolves tokens, overrides and nested fallbacks', () => {
  expect(resolveScatterLineChartColors(element).series).toEqual(
    CHART_COLOR_VARIABLES.map(() => '#123456'),
  );
  expect(resolveScatterLineChartColors(element, { series: [] }).series).toEqual(
    CHART_COLOR_VARIABLES.map(() => '#123456'),
  );
  expect(
    resolveScatterLineChartColors(element, { ...colors, series: [' var(--nested) ', 'blue'] })
      .series,
  ).toEqual(['red', 'blue']);
  expect(() =>
    resolveScatterLineChartColors(element, { ...colors, series: ['var(--absent)'] }),
  ).toThrow('Unable to resolve');
  const original = String.prototype.match;
  const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
    this: string,
    pattern,
  ) {
    return String(this) === 'var(--broken)'
      ? ['var(--broken)']
      : (Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null);
  });
  try {
    expect(
      resolveScatterLineChartColors(element, { ...colors, series: ['var(--broken)'] }).series,
    ).toEqual(['var(--broken)']);
  } finally {
    spy.mockRestore();
  }
  element.removeAttribute('style');
  expect(() => resolveScatterLineChartColors(element)).toThrow('Missing required');
});
it('normalizes series and background', () => {
  const input = {
    element,
    colors,
    appearance: 'smooth' as const,
    data: { series: [{ label: 'A', data: [[1, 2]] as [number, number][] }] },
  };
  expect(createScatterLineChartDefinition(input).series[0]).toMatchObject({
    color: 'red',
    pointColor: 'red',
  });
  expect(
    createScatterLineChartDefinition({
      ...input,
      options: { pointRadius: 3, pointHoverRadius: 5, chartBackground: 'var(--nested)' },
    }),
  ).toMatchObject({ chartBackground: 'red', series: [{ pointRadius: 3, pointHoverRadius: 5 }] });
  expect(
    createScatterLineChartDefinition({
      ...input,
      data: {
        series: [
          {
            label: 'B',
            data: [],
            color: 'blue',
            pointColor: 'green',
            pointRadius: -1,
            pointHoverRadius: -1,
            borderWidth: -1,
          },
        ],
      },
    }).series[0],
  ).toMatchObject({ pointRadius: 0, pointHoverRadius: 0, borderWidth: 0 });
  expect(() =>
    createScatterLineChartDefinition({ ...input, colors: { ...colors, series: [] } }),
  ).toThrow('At least one');
});
it('merges native axes, legends, tooltips and series', () => {
  const base = {
    series: [
      { type: 'line' as const, data: [[1, 2]], itemStyle: { color: 'red' } },
      { type: 'line' as const, data: [] },
    ],
    legend: { show: true },
    tooltip: { trigger: 'item' as const },
  };
  expect(mergeScatterLineChartOptions(base).series).toEqual(base.series);
  expect(mergeScatterLineChartOptions(base, { series: [] }).series).toEqual([]);
  for (const options of [
    {
      crosshair: true,
      boldLabels: true,
      boldLegends: true,
      showLegend: true,
      height: 300,
      series: { type: 'line', itemStyle: { color: 'blue' } },
    },
    {
      crosshair: false,
      boldLabels: false,
      boldLegends: false,
      legend: [{ show: false }, { show: true }],
      grid: [{}],
      xAxis: [{}, {}],
      yAxis: [{}, {}],
      tooltip: [
        { trigger: 'none', axisPointer: { type: 'cross', snap: false } },
        { trigger: 'axis', axisPointer: { type: 'line' } },
      ],
      series: [{ type: 'line' }, { type: 'line' }, { type: 'line' }],
    },
    { showLegend: false, tooltip: { trigger: 'none' }, crosshair: true },
    { tooltip: { axisPointer: { type: 'shadow' } } },
    { tooltip: { axisPointer: { type: 'none' } } },
    { tooltip: { trigger: 'invalid', axisPointer: { type: 'invalid' } } },
  ] as unknown as ScatterLineChartOptions[])
    expect(mergeScatterLineChartOptions(base, options)).toBeDefined();
  expect(mergeScatterLineChartOptions({}, { series: { type: 'line' } }).series).toEqual([
    { type: 'line' },
  ]);
  expect(
    mergeScatterLineChartOptions({ series: { type: 'line' } }, { series: { type: 'line' } }).series,
  ).toBeDefined();
});
