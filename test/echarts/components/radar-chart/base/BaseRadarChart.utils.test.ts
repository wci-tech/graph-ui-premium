import { expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  RadarChartResolvedColors,
  RadarChartOptions,
} from '@/components/echarts/components/radar-chart/RadarChart.types';
import {
  resolveRadarChartColors,
  createRadarChartDefinition,
  mergeRadarChartOptions,
} from '@/components/echarts/components/radar-chart/base/BaseRadarChart.utils';
const element = document.createElement('div');
const colors: RadarChartResolvedColors = {
  series: ['red', 'blue'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
it('resolves defaults, nested variables, overrides and errors', () => {
  const values = new Map<string, string>();
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    values.set(key, '#123456');
  values.set('--nested', 'var(--missing, red)');
  const spy = vi.spyOn(globalThis, 'getComputedStyle').mockReturnValue({
    getPropertyValue: (key: string) => values.get(key) ?? '',
  } as CSSStyleDeclaration);
  try {
    expect(resolveRadarChartColors(element).series).toEqual(
      CHART_COLOR_VARIABLES.map(() => '#123456'),
    );
    expect(resolveRadarChartColors(element, { series: [] }).series).toEqual(
      CHART_COLOR_VARIABLES.map(() => '#123456'),
    );
    expect(
      resolveRadarChartColors(element, { ...colors, series: [' var(--nested) ', 'blue'] }),
    ).toEqual(colors);
    expect(() =>
      resolveRadarChartColors(element, { ...colors, series: ['var(--absent)'] }),
    ).toThrow('Unable to resolve');
    const original = String.prototype.match;
    const match = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      return String(this) === 'var(--broken)'
        ? ['var(--broken)']
        : (Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null);
    });
    try {
      expect(
        resolveRadarChartColors(element, { ...colors, series: ['var(--broken)'] }).series,
      ).toEqual(['var(--broken)']);
    } finally {
      match.mockRestore();
    }
    values.clear();
    expect(() => resolveRadarChartColors(element)).toThrow('Missing required');
  } finally {
    spy.mockRestore();
  }
});
it('creates radar definitions with normalized values and overrides', () => {
  const data = { labels: ['A'], series: [{ label: 'A', data: [1, NaN] }] };
  const input = { element, data, colors };
  expect(createRadarChartDefinition(input)).toMatchObject({
    type: 'radar',
    series: [{ label: 'A', data: [1, 0], color: 'red' }],
    showLegend: true,
  });
  expect(
    createRadarChartDefinition({
      ...input,
      data: {
        ...data,
        series: [
          {
            label: 'A',
            data: [2],
            color: 'blue',
            pointColor: 'red',
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      options: {
        legend: { show: false },
        boldLabels: true,
        boldLegends: true,
        chartBackground: 'white',
      },
    }),
  ).toMatchObject({
    showLegend: false,
    chartBackground: 'white',
    series: [{ color: 'blue', pointColor: 'red', pointRadius: 0, borderWidth: 2 }],
  });
  expect(createRadarChartDefinition({ ...input, options: { showLegend: false } }).showLegend).toBe(
    false,
  );
  expect(() => createRadarChartDefinition({ ...input, colors: { ...colors, series: [] } })).toThrow(
    'At least one',
  );
});
it('merges native options and retains generated data', () => {
  const generated = {
    radar: {
      axisName: { color: 'red' },
      axisLine: { lineStyle: { color: 'red' } },
      splitLine: { lineStyle: { width: 1 } },
      splitArea: { areaStyle: { color: ['red'] } },
    },
    legend: { textStyle: { color: 'red' } },
    tooltip: { textStyle: { color: 'red' }, axisPointer: { show: false } },
    series: [
      {
        type: 'radar',
        data: [
          { value: [1], itemStyle: { color: 'red' }, emphasis: { itemStyle: { color: 'blue' } } },
          2,
        ],
      },
    ],
  } as unknown as RadarChartOptions;
  expect(mergeRadarChartOptions(generated)).toMatchObject({ series: generated.series });
  expect(
    mergeRadarChartOptions(generated, {
      height: 300,
      showLegend: false,
      radar: { axisName: { color: 'blue' } },
      legend: { textStyle: { color: 'blue' } },
      tooltip: { textStyle: { color: 'blue' } },
      series: [
        { type: 'radar', symbol: 'circle', symbolSize: 4, itemStyle: { color: 'blue' } },
        { type: 'radar', data: [] },
      ],
    }),
  ).toMatchObject({
    height: 300,
    legend: { show: false },
    series: [
      { data: [{ value: [1], symbol: 'circle', symbolSize: 4, itemStyle: { color: 'blue' } }, 2] },
      { data: [] },
    ],
  });
  expect(mergeRadarChartOptions(generated, { series: { type: 'radar', data: [] } })).toMatchObject({
    series: [{ data: [] }],
  });
  mergeRadarChartOptions(
    { ...generated, series: { type: 'radar' } },
    { series: { type: 'radar' } },
  );
  mergeRadarChartOptions(generated, {
    radar: [],
    legend: [],
    tooltip: [],
  } as unknown as RadarChartOptions);
});
