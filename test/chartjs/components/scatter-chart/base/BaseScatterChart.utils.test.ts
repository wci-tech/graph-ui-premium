import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveScatterChartColors,
  createScatterChartData,
  createScatterChartOptions,
  scatterCrosshairPlugin,
} from '@/components/chartjs/components/scatter-chart/base/BaseScatterChart.utils';
import type { ScatterChartOptions } from '@/components/chartjs/components/scatter-chart/ScatterChart.types';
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
});
afterEach(() => {
  element.remove();
  element.removeAttribute('style');
  vi.restoreAllMocks();
});
it('resolves tokens, overrides and nested fallbacks', () => {
  expect(resolveScatterChartColors(element).series).toEqual(
    CHART_COLOR_VARIABLES.map(() => '#123456'),
  );
  expect(resolveScatterChartColors(element, { series: [] }).series).toEqual(
    CHART_COLOR_VARIABLES.map(() => '#123456'),
  );
  expect(
    resolveScatterChartColors(element, { ...colors, series: [' var(--nested) ', 'blue'] }).series,
  ).toEqual(['red', 'blue']);
  expect(() =>
    resolveScatterChartColors(element, { ...colors, series: ['var(--absent)'] }),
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
      resolveScatterChartColors(element, { ...colors, series: ['var(--broken)'] }).series,
    ).toEqual(['var(--broken)']);
  } finally {
    spy.mockRestore();
  }
  element.removeAttribute('style');
  expect(() => resolveScatterChartColors(element)).toThrow('Missing required');
});
it('normalizes datasets and radius precedence', () => {
  const data = [{ label: 'A', data: [{ x: 1, y: 2 }] }];
  const input = { data, colors, rootElement: element };
  expect(createScatterChartData(input).datasets?.[0]).toMatchObject({
    borderColor: 'red',
    pointStyle: 'circle',
  });
  expect(
    createScatterChartData({
      ...input,
      options: { pointRadius: 3, pointHoverRadius: 5, pointStyle: 'rect' },
    }).datasets?.[0],
  ).toMatchObject({ pointRadius: 3, pointHoverRadius: 5, pointStyle: 'rect' });
  expect(
    createScatterChartData({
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
  expect(() => createScatterChartData({ ...input, colors: { ...colors, series: [] } })).toThrow(
    'At least one',
  );
});
it('merges options and formats tooltips', () => {
  const input = { colors, rootElement: element };
  const result = createScatterChartOptions(input);
  expect(result).toMatchObject({ responsive: true, maintainAspectRatio: false });
  const callbacks = (
    result['plugins'] as {
      tooltip: {
        callbacks: { title: (items: unknown[]) => string; label: (item: unknown) => string };
      };
    }
  ).tooltip.callbacks;
  expect(callbacks.title([])).toBe('');
  expect(callbacks.title([{ dataset: { label: 'A' } }])).toBe('A');
  expect(callbacks.label({ parsed: { x: 1, y: 2 } })).toBe('(1, 2)');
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
        scatterCrosshair: { width: 2 },
      },
      layout: { padding: { top: 4 } },
      animation: { duration: 10 },
    },
    { showLegend: true },
  ] as unknown as ScatterChartOptions[])
    expect(createScatterChartOptions({ ...input, options })).toBeDefined();
});
it('draws crosshair only for valid active points', () => {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    setLineDash: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
  };
  const draw = (config: unknown, point?: { x: number; y: number }) => {
    const chart = {
      ctx,
      options: { plugins: config },
      chartArea: { left: 0, right: 100, top: 0, bottom: 100 },
      getActiveElements: () => (point ? [{ element: point }] : []),
    } as unknown as Parameters<NonNullable<typeof scatterCrosshairPlugin.afterDatasetsDraw>>[0];
    scatterCrosshairPlugin.afterDatasetsDraw?.(chart, {}, {}, false);
  };
  draw(false);
  draw({ scatterCrosshair: { enabled: false } });
  draw({ scatterCrosshair: { enabled: true } });
  for (const [x, y] of [
    [NaN, 20],
    [20, NaN],
    [-1, 20],
    [101, 20],
    [20, -1],
    [20, 101],
  ] as const)
    draw({ scatterCrosshair: { enabled: true } }, { x, y });
  expect(ctx.stroke).not.toHaveBeenCalled();
  draw({ scatterCrosshair: { enabled: true } }, { x: 20, y: 30 });
  expect(ctx.stroke).toHaveBeenCalledTimes(2);
  draw(
    {
      scatterCrosshair: {
        enabled: true,
        color: 'red',
        width: 2,
        dash: [2],
        showHorizontal: false,
        showVertical: false,
      },
    },
    { x: 20, y: 30 },
  );
  expect(ctx.stroke).toHaveBeenCalledTimes(2);
});
