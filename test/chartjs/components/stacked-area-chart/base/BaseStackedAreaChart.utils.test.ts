import { expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveStackedAreaChartColors,
  createStackedAreaChartData,
  createStackedAreaChartOptions,
} from '@/components/chartjs/components/stacked-area-chart/base/BaseStackedAreaChart.utils';
import type { StackedAreaChartOptions } from '@/components/chartjs/components/stacked-area-chart/StackedAreaChart.types';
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
it('normalizes datasets and draws gradients', () => {
  const { element, colors } = setup();
  const addColorStop = vi.fn();
  const gradient = { addColorStop };
  const context = {
    chart: {
      ctx: { createLinearGradient: vi.fn(() => gradient) },
      chartArea: { top: 0, bottom: 100 },
    },
  };
  for (const appearance of ['basic', 'smooth'] as const)
    for (const fillOpacity of [0, 0.5, -1, 2, NaN]) {
      const result = createStackedAreaChartData({
        labels: ['A'],
        rootElement: element,
        colors,
        appearance,
        fillOpacity,
        data: ['#abc', '#123456', '#123456ff', 'rgb(1,2,3)', 'rgba(1,2,3,0.5)', 'red'].map(
          (color, index) => ({
            label: color,
            data: [1],
            color,
            ...(index === 0
              ? {
                  pointColor: 'blue',
                  pointRadius: 0,
                  pointHoverRadius: 3,
                  borderWidth: 2,
                  tension: 0,
                }
              : {}),
          }),
        ),
      });
      for (const dataset of result.datasets ?? []) {
        const background = dataset.backgroundColor as unknown as (value: unknown) => unknown;
        expect(background(context)).toBe(gradient);
        expect(typeof background({ chart: {} })).toBe('string');
      }
    }
  const input = {
    labels: ['A'],
    rootElement: element,
    colors,
    appearance: 'basic' as const,
    data: [{ label: 'A', data: [1] }],
  };
  expect(createStackedAreaChartData(input).datasets?.[0]).toMatchObject({
    borderColor: colors.series[0],
    fill: 'stack',
  });
  expect(() => createStackedAreaChartData({ ...input, colors: { ...colors, series: [] } })).toThrow(
    'At least one series color',
  );
});
it('merges options and formats totals', () => {
  const { element, colors } = setup();
  const base = { colors, rootElement: element };
  const result = createStackedAreaChartOptions(base);
  expect(result).toMatchObject({
    responsive: true,
    scales: { x: { stacked: true }, y: { stacked: true } },
  });
  const plugins = result['plugins'] as unknown as {
    tooltip: { callbacks: { footer: (items: { raw: unknown }[]) => string } };
  };
  expect(
    plugins.tooltip.callbacks.footer(
      [1, [0, 2], [0, 'x'], { y: 3 }, { y: 'x' }, null].map((raw) => ({ raw })),
    ),
  ).toBe('Total: 6');
  for (const options of [
    { crosshair: true },
    { crosshair: true, plugins: { crosshair: false } },
    { crosshair: true, plugins: { crosshair: { enabled: false } } },
    { crosshair: true, plugins: { tooltip: false } },
    { crosshair: true, plugins: { tooltip: { enabled: false } } },
    { plugins: { legend: false, datalabels: false } },
    { plugins: { legend: { display: false } } },
    {
      showLegend: false,
      boldLabels: true,
      boldLegends: true,
      animation: false,
      layout: { padding: 4 },
      height: 300,
      chartBackground: 'var(--nested)',
    },
    {
      animation: { duration: 1 },
      layout: { padding: { top: 2 } },
      scales: { x: { ticks: { font: { size: 12 } } } },
    },
  ]) {
    expect(
      createStackedAreaChartOptions({ ...base, options: options as StackedAreaChartOptions }),
    ).toMatchObject({ responsive: true });
  }
});
