import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveStackedBarChartColors,
  createStackedBarChartData,
  createStackedBarChartOptions,
} from '@/components/chartjs/components/stacked-bar-chart/base/BaseStackedBarChart.utils';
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
it('builds stacked datasets in both orientations', () => {
  const { element, colors } = setup();
  const input = {
    labels: ['Jan'],
    data: [
      { label: 'A', data: [1], color: 'red' },
      { label: 'B', data: [2], borderRadius: 4 },
    ],
    colors,
    rootElement: element,
  };
  expect(createStackedBarChartData({ ...input, horizontal: false }).datasets?.[0]).toMatchObject({
    borderRadius: 0,
    backgroundColor: 'red',
  });
  expect(
    createStackedBarChartData({
      ...input,
      horizontal: true,
      barWidth: 20,
      maxBarWidth: 10,
      stackId: 'custom',
    }).datasets?.[1],
  ).toMatchObject({
    barThickness: 10,
    stack: 'custom',
    borderRadius: { topRight: 4, bottomRight: 4 },
  });
  expect(
    createStackedBarChartData({ ...input, horizontal: false, barWidth: 20 }).datasets?.[1],
  ).toMatchObject({ barThickness: 20 });
  expect(
    createStackedBarChartData({ ...input, horizontal: false, maxBarWidth: 12 }).datasets?.[1],
  ).toMatchObject({ maxBarThickness: 12 });
  expect(() =>
    createStackedBarChartData({ ...input, horizontal: false, colors: { ...colors, series: [] } }),
  ).toThrow('At least one');
});
it('merges options and executes callbacks', () => {
  const { element, colors } = setup();
  const input = { colors, rootElement: element, resolveLabelColor: () => 'white' };
  const defaults = createStackedBarChartOptions(input);
  const plugins = defaults['plugins'] as unknown as {
    tooltip: { callbacks: { label: (x: unknown) => string; footer: (x: unknown[]) => string } };
    datalabels: { formatter: (x: unknown) => number; color: (x: unknown) => string };
  };
  for (const [raw, value] of [
    [2, 2],
    [[1, 'x'], 1],
    [['x'], 0],
    [{ y: 3 }, 3],
    [{ x: 4 }, 4],
    [{}, 0],
    [null, 0],
  ] as const) {
    expect(plugins.tooltip.callbacks.label({ dataset: {}, raw })).toBe(`Dataset: ${value}`);
    expect(plugins.datalabels.formatter(raw)).toBe(value);
  }
  expect(plugins.tooltip.callbacks.label({ dataset: { label: 'A' }, raw: 2 })).toBe('A: 2');
  expect(plugins.tooltip.callbacks.footer([{ raw: 2 }, { raw: 3 }])).toBe('Total: 5');
  expect(plugins.datalabels.color({ dataset: { backgroundColor: 'red' } })).toBe('white');
  expect(plugins.datalabels.color({ dataset: {} })).toBe(colors.tooltipText);
  type Options = NonNullable<Parameters<typeof createStackedBarChartOptions>[0]['options']>;
  for (const options of [
    { crosshair: true },
    { crosshair: true, events: [] },
    { crosshair: true, plugins: { tooltip: false, legend: false, datalabels: false } },
    { crosshair: true, plugins: { tooltip: { enabled: false }, legend: { display: false } } },
    {
      horizontal: true,
      boldLabels: true,
      boldLegends: true,
      showLegend: false,
      showDataLabels: false,
      height: 300,
      chartBackground: 'red',
      animation: false,
    },
  ]) {
    expect(createStackedBarChartOptions({ ...input, options: options as Options })).toBeDefined();
  }
});
