import { expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { WaterfallChartOptions } from '@/components/chartjs/components/waterfall-chart/WaterfallChart.types';
import {
  resolveWaterfallChartColors,
  createWaterfallChartData,
  createWaterfallChartOptions,
} from '@/components/chartjs/components/waterfall-chart/base/BaseWaterfallChart.utils';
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
it('builds floating bars, palette fallbacks and sizing', () => {
  const build = (series: string[], options?: WaterfallChartOptions, values = data) =>
    createWaterfallChartData({
      labels,
      data: values,
      colors: { ...colors, series },
      ...(options ? { options } : {}),
    });
  const result = build(colors.series, {
    totalIndices: [0, 3, -1, 99, 1.5],
    barWidth: 20,
    barMaxWidth: 10,
  });
  expect(result.datasets?.[0]).toMatchObject({
    data: [
      [0, 10],
      [10, 15],
      [15, 12],
      [0, 12],
    ],
    barThickness: 10,
  });
  const background = result.datasets?.[0]?.backgroundColor as unknown as (context: {
    dataIndex: number;
  }) => string;
  expect([0, 1, 2, 99].map((dataIndex) => background({ dataIndex }))).toEqual([
    'blue',
    'green',
    'red',
    'blue',
  ]);
  expect(build(['blue'], { barWidth: 20 }).datasets?.[0]).toMatchObject({ barThickness: 20 });
  expect(build(['blue'], { barMaxWidth: 30 }).datasets?.[0]).toMatchObject({ maxBarThickness: 30 });
  expect(build(['blue'], undefined, []).datasets?.[0]?.data).toEqual([]);
  expect(build(['blue', 'yellow', 'green', 'gray', 'red']).datasets?.[0]?.data).toEqual([
    [0, 10],
    [10, 15],
    [15, 12],
    [12, 24],
  ]);
  expect(() => build([])).toThrow('At least one series color');
});
it('merges options and formats totals and signed changes', () => {
  const build = (options?: WaterfallChartOptions) =>
    createWaterfallChartOptions({
      colors,
      data,
      rootElement: element,
      ...(options ? { options } : {}),
    });
  const defaults = build();
  expect(defaults).toMatchObject({
    responsive: true,
    plugins: { crosshair: { enabled: false }, legend: { display: false } },
  });
  const plugins = defaults['plugins'] as unknown as {
    datalabels: { formatter: (value: unknown, context: { dataIndex: number }) => unknown };
    tooltip: { callbacks: { label: (context: { raw: unknown; dataIndex: number }) => string } };
  };
  const format = plugins.datalabels.formatter;
  expect(format([0, 10], { dataIndex: 0 })).toBe(10);
  expect(format([10, 15], { dataIndex: 1 })).toBe('+5');
  expect(format([15, 12], { dataIndex: 2 })).toBe('-3');
  expect(format([2, 5], { dataIndex: 99 })).toBe('+3');
  expect(format(null, { dataIndex: 99 })).toBe('0');
  expect(format(['bad'], { dataIndex: 99 })).toBe('0');
  const label = plugins.tooltip.callbacks.label;
  expect(label({ raw: [0, 10], dataIndex: 0 })).toBe('Total: 10');
  expect(label({ raw: [10, 15], dataIndex: 1 })).toBe('Change: +5 (Total: 15)');
  expect(label({ raw: [15, 12], dataIndex: 2 })).toBe('Change: -3 (Total: 12)');
  expect(label({ raw: [5, 2], dataIndex: 99 })).toBe('Change: -3 (Total: 2)');
  expect(
    build({
      crosshair: true,
      showLegend: true,
      boldLabels: true,
      boldLegends: true,
      showDataLabels: false,
      chartBackground: 'var(--nested)',
      height: 300,
    }),
  ).toMatchObject({
    height: 300,
    chartBackground: 'red',
    plugins: {
      crosshair: { enabled: true },
      legend: { display: true },
      datalabels: { display: false },
    },
  });
  for (const options of [
    { events: [] },
    { plugins: { tooltip: false } },
    { plugins: { tooltip: { enabled: false } } },
    { plugins: { crosshair: false } },
    { plugins: { crosshair: { enabled: false } } },
  ]) {
    expect(build({ ...options, crosshair: true } as WaterfallChartOptions)).toMatchObject({
      plugins: { crosshair: { enabled: false } },
    });
  }
  expect(
    build({
      animation: false,
      plugins: { legend: false, datalabels: false },
    } as unknown as WaterfallChartOptions),
  ).toMatchObject({ animation: false, plugins: { legend: { display: false }, datalabels: false } });
  expect(build({ plugins: { legend: { display: true } } } as WaterfallChartOptions)).toMatchObject({
    plugins: { legend: { display: true } },
  });
});
