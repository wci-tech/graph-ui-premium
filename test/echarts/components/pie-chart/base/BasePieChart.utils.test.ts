import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  PieChartResolvedColors,
  PieChartOptions,
} from '@/components/echarts/components/pie-chart/PieChart.types';
const colors: PieChartResolvedColors = {
  series: ['red', 'blue'],
  label: 'black',
  border: 'white',
  crosshair: 'black',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
const element = document.createElement('div');
import {
  resolvePieChartColors,
  createPieChartDefinition,
  resolvePieRadius,
  resolvePieCenter,
  mergePieChartOptions,
} from '@/components/echarts/components/pie-chart/base/BasePieChart.utils';
import type { EChartsOption } from 'echarts';
it('resolves tokens, overrides, nested colors and errors', () => {
  const el = document.createElement('div');
  const values = new Map<string, string>();
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    values.set(key, '#123456');
  values.set('--nested', 'var(--missing, red)');
  const spy = vi.spyOn(globalThis, 'getComputedStyle').mockReturnValue({
    getPropertyValue: (key: string) => values.get(key) ?? '',
  } as CSSStyleDeclaration);
  try {
    expect(resolvePieChartColors(el).series).toEqual(CHART_COLOR_VARIABLES.map(() => '#123456'));
    expect(resolvePieChartColors(el, { series: [] }).series).toEqual(
      CHART_COLOR_VARIABLES.map(() => '#123456'),
    );
    expect(resolvePieChartColors(el, { ...colors, series: [' var(--nested) ', 'blue'] })).toEqual(
      colors,
    );
    expect(() => resolvePieChartColors(el, { ...colors, series: ['var(--absent)'] })).toThrow(
      'Unable to resolve',
    );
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
      expect(resolvePieChartColors(el, { ...colors, series: ['var(--broken)'] }).series).toEqual([
        'var(--broken)',
      ]);
    } finally {
      match.mockRestore();
    }
    values.clear();
    expect(() => resolvePieChartColors(el)).toThrow('Missing required');
  } finally {
    spy.mockRestore();
  }
});
it('creates definitions and validates radius and center', () => {
  const data = { labels: ['A'], data: [1] };
  expect(createPieChartDefinition({ element, data, colors })).toMatchObject({
    type: 'pie',
    labels: ['A'],
    data: [1],
  });
  expect(
    createPieChartDefinition({
      element,
      data: { ...data, label: 'Custom' },
      colors,
      options: { chartBackground: 'red' },
    }),
  ).toMatchObject({ label: 'Custom', chartBackground: 'red' });
  for (const value of [50, '50%', [10, '50%']]) expect(resolvePieRadius(value, 20)).toEqual(value);
  for (const value of [null, [], [1], [1, false]]) expect(resolvePieRadius(value, 20)).toBe(20);
  for (const value of [
    [1, '50%'],
    ['50%', 2],
  ])
    expect(resolvePieCenter(value, [0, 0])).toEqual(value);
  for (const value of [null, [], [1], [1, false]])
    expect(resolvePieCenter(value, [0, 0])).toEqual([0, 0]);
});
it('merges generated and native series, legend and tooltip branches', () => {
  const generated: EChartsOption = {
    color: ['red', 'blue'],
    series: [
      {
        type: 'pie',
        label: { position: 'inside' },
        data: [
          { name: 'A', value: 1, itemStyle: { color: 'red' } },
          { name: 'B', value: 2, itemStyle: { color: 'blue' } },
        ],
      },
    ],
    legend: { bottom: 0 },
    tooltip: { textStyle: { color: 'black' } },
  };
  const contrast = vi.fn(() => 'white');
  expect(mergePieChartOptions(generated, undefined, contrast)).toBeDefined();
  expect(contrast).toHaveBeenCalledWith('red');
  const variants: unknown[] = [
    {
      boldLabels: true,
      boldLegends: true,
      height: 300,
      animation: false,
      animationDuration: 10,
      animationDurationUpdate: 20,
      animationEasing: 'linear',
      animationEasingUpdate: 'linear',
      legend: [{ top: 0, right: 0 }, { top: 'auto' }, { show: false }],
      tooltip: [{ textStyle: { color: 'red' } }],
      series: { type: 'pie', color: ['green'], colorBy: 'series', label: { position: 'inner' } },
    },
    {
      legend: { top: 0, bottom: 0, right: 0, left: 0 },
      series: [{ type: 'pie', label: { position: 'outside' } }],
    },
    { series: { type: 'pie', label: { position: 'outer' } } },
    { series: { type: 'pie', label: { position: 'inside', color: 'black' } } },
    { series: { type: 'pie', emphasis: { label: { color: 'black' } } } },
    { series: { type: 'pie', itemStyle: { color: 'green' } } },
    { series: { type: 'pie', itemStyle: { color: () => 'red' } } },
    { color: [] },
    { legend: { show: false } },
  ];
  for (const options of variants)
    expect(mergePieChartOptions(generated, options as PieChartOptions, contrast)).toBeDefined();
  expect(mergePieChartOptions({}, undefined)).toBeDefined();
  expect(
    mergePieChartOptions({ series: { type: 'pie', data: [1, { value: 2 }] } }, undefined, contrast),
  ).toBeDefined();
  expect(
    mergePieChartOptions(
      { series: { type: 'pie', label: { position: 'inside' }, data: [{ value: 1 }] } },
      undefined,
      contrast,
    ),
  ).toBeDefined();
});
