import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveScatterLineChartColors,
  createScatterLineChartData,
  createScatterLineChartOptions,
} from '@/components/chartjs/components/scatter-line-chart/base/BaseScatterLineChart.utils';
import type { ScatterLineChartOptions } from '@/components/chartjs/components/scatter-line-chart/ScatterLineChart.types';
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
  expect(() => resolveScatterLineChartColors(element)).toThrow(
    '[ScatterLineChart] CSS variable "--wci-chart-blue" is not defined.',
  );
});
it('normalizes datasets and radius precedence', () => {
  const data = [{ label: 'A', data: [{ x: 1, y: 2 }] }];
  const input = { data, colors, rootElement: element, appearance: 'smooth' as const };
  expect(createScatterLineChartData(input).datasets?.[0]).toMatchObject({
    borderColor: 'red',
    pointStyle: 'circle',
  });
  expect(
    createScatterLineChartData({
      ...input,
      options: { pointRadius: 3, pointHoverRadius: 5, pointStyle: 'rect' },
    }).datasets?.[0],
  ).toMatchObject({ pointRadius: 3, pointHoverRadius: 5, pointStyle: 'rect' });
  expect(
    createScatterLineChartData({
      ...input,
      data: [
        {
          ...data[0]!,
          color: 'blue',
          pointColor: 'green',
          pointRadius: -1,
          pointHoverRadius: -2,
          borderWidth: -1,
          pointStyle: 'triangle',
        },
      ],
    }).datasets?.[0],
  ).toMatchObject({ pointRadius: 0, pointHoverRadius: 0, pointBorderWidth: 0 });
  expect(
    createScatterLineChartData({ ...input, appearance: 'basic', options: { borderWidth: 4 } })
      .datasets?.[0],
  ).toMatchObject({ borderWidth: 4, cubicInterpolationMode: 'default' });
  expect(() => createScatterLineChartData({ ...input, colors: { ...colors, series: [] } })).toThrow(
    'At least one',
  );
});
it('merges options and formats tooltips', () => {
  const input = { colors, rootElement: element };
  const result = createScatterLineChartOptions(input);
  expect(result).toMatchObject({ responsive: true, maintainAspectRatio: false });
  const callbacks = (
    result['plugins'] as {
      tooltip: {
        callbacks: { title: (items: unknown[]) => string; label: (item: unknown) => string };
      };
    }
  ).tooltip.callbacks;
  expect(callbacks.label({ dataset: {}, parsed: { x: 1, y: 2 } })).toBe('Dataset: (1, 2)');
  expect(callbacks.label({ dataset: { label: 'A' }, parsed: { x: 1, y: 2 } })).toBe('A: (1, 2)');
  for (const options of [
    {
      crosshair: true,
      boldLabels: true,
      boldLegends: true,
      showLegend: false,
      height: 300,
      chartBackground: 'var(--nested)',
      layout: { padding: 4 },
      animation: false,
      plugins: { legend: false, tooltip: false, datalabels: false },
    },
    {
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: {} },
        crosshair: { lineWidth: 2 },
      },
      layout: { padding: { top: 4 } },
      animation: { duration: 10 },
    },
    { showLegend: true },
    { crosshair: true },
    { crosshair: true, plugins: { crosshair: false } },
    { crosshair: true, plugins: { tooltip: false } },
    { crosshair: true, plugins: { tooltip: { enabled: false } } },
    { plugins: { datalabels: false } },
  ] as unknown as ScatterLineChartOptions[])
    expect(createScatterLineChartOptions({ ...input, options })).toBeDefined();
});
