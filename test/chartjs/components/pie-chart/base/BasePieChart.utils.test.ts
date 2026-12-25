import { expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  PieChartResolvedColors,
  PieChartOptions,
} from '@/components/chartjs/components/pie-chart/PieChart.types';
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
  createPieChartData,
  createPieChartOptions,
  createPieCrosshairPlugin,
} from '@/components/chartjs/components/pie-chart/base/BasePieChart.utils';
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
it('normalizes values and honors native colors', () => {
  const input = { labels: ['A', 'B', 'C', 'D'], data: [2, -1, NaN], colors };
  expect(createPieChartData(input).datasets?.[0]).toMatchObject({
    label: 'Pie',
    data: [2, 0, 0, 0],
    backgroundColor: ['red', 'blue', 'red', 'blue'],
  });
  for (const options of [
    { backgroundColor: 'red' },
    { elements: { arc: { backgroundColor: 'red' } } },
    { datasets: { pie: { backgroundColor: 'red' } } },
  ])
    expect(
      createPieChartData({ ...input, label: 'Custom', options: options as PieChartOptions })
        .datasets?.[0],
    ).not.toHaveProperty('backgroundColor');
  expect(() => createPieChartData({ ...input, colors: { ...colors, series: [] } })).toThrow(
    'At least one',
  );
});
it('merges options and invokes native callbacks', () => {
  const contrast = vi.fn(() => 'white');
  const make = (options?: PieChartOptions, useContrast = true) =>
    createPieChartOptions({
      element,
      colors,
      ...(options ? { options } : {}),
      ...(useContrast ? { resolveLabelColor: contrast } : {}),
    });
  const defaults = make();
  type Callback = (...args: unknown[]) => unknown;
  const plugins = defaults['plugins'] as unknown as {
    tooltip: { callbacks: { label: Callback } };
    datalabels: { formatter: Callback; color: Callback };
  };
  const context = {
    dataIndex: 0,
    datasetIndex: 0,
    dataset: { data: [1, 1, 1, -1, NaN] },
    label: 'A',
    formattedValue: '1',
    chart: {
      getDataVisibility: (i: number) => i !== 2,
      getDatasetMeta: () => ({ data: [{ options: { backgroundColor: 'red' } }] }),
    },
  };
  expect(plugins.tooltip.callbacks.label(context)).toBe('A: 1 (50%)');
  expect(plugins.tooltip.callbacks.label({ ...context, label: '', dataIndex: 99 })).toBe(
    'Value: 1 (0%)',
  );
  expect(plugins.datalabels.formatter(1, context)).toBe('50%');
  expect(plugins.datalabels.formatter(0, context)).toBe('');
  expect(plugins.datalabels.formatter('bad', context)).toBe('');
  expect(plugins.datalabels.formatter(1, { ...context, dataset: { data: [0] } })).toBe('0%');
  expect(
    plugins.datalabels.formatter(1, {
      ...context,
      dataset: { data: [Number.MAX_VALUE, Number.MAX_VALUE] },
    }),
  ).toBe('0%');
  plugins.datalabels.formatter(1, {
    ...context,
    chart: { ...context.chart, getDataVisibility: () => true },
  });
  expect(plugins.datalabels.color(context)).toBe('white');
  expect(plugins.datalabels.color({ ...context, dataIndex: 99 })).toBe('black');
  expect(
    make({
      crosshair: true,
      events: [],
      animation: false,
      plugins: { legend: false, tooltip: false, datalabels: false },
    } as unknown as PieChartOptions)['plugins'],
  ).toMatchObject({
    pieCrosshair: { enabled: false },
    legend: false,
    tooltip: false,
    datalabels: false,
  });
  for (const options of [
    {
      crosshair: true,
      events: ['mousemove'],
      height: 300,
      chartBackground: 'red',
      radius: 50,
      backgroundColor: 'blue',
      borderColor: 'red',
      borderWidth: 2,
      borderRadius: 3,
      hoverBorderColor: 'blue',
      hoverBorderWidth: 4,
      hoverOffset: 5,
      spacing: 2,
      boldLabels: true,
      boldLegends: true,
    },
    { elements: { arc: { borderWidth: 3 } }, plugins: { datalabels: { align: 'end' } } },
    { borderWidth: 3, plugins: { datalabels: { anchor: 'end' } } },
    { plugins: { datalabels: { align: 'center', anchor: 'center' } } },
  ])
    expect(make(options as unknown as PieChartOptions)).toBeDefined();
  expect(make(undefined, false)['plugins']).toBeDefined();
});
it('draws and clears the crosshair', () => {
  const plugin = createPieCrosshairPlugin();
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    setLineDash: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
  };
  const chart = {
    ctx,
    chartArea: { left: 0, right: 100, top: 0, bottom: 100 },
  } as unknown as Parameters<NonNullable<typeof plugin.afterDatasetsDraw>>[0];
  const draw = (options: Record<string, unknown>) =>
    plugin.afterDatasetsDraw?.(chart, {}, options, false);
  const event = (
    x: number | null,
    y: number | null,
    type = 'mousemove',
    inChartArea = true,
    enabled = true,
  ) => {
    const args = { event: { x, y, type }, inChartArea, changed: false } as unknown as Parameters<
      NonNullable<typeof plugin.afterEvent>
    >[1];
    plugin.afterEvent?.(chart, args, { enabled });
    return args.changed;
  };
  draw({ enabled: true });
  expect(event(20, 30)).toBe(true);
  expect(event(20, 30)).toBe(false);
  draw({ enabled: true });
  expect(ctx.stroke).toHaveBeenCalledTimes(2);
  draw({
    enabled: true,
    color: 'red',
    lineWidth: 2,
    lineDash: [2],
    showHorizontal: false,
    showVertical: false,
  });
  draw({ enabled: false });
  for (const [x, y] of [
    [-1, 20],
    [101, 20],
    [20, -1],
    [20, 101],
  ] as const) {
    event(x, y);
    draw({ enabled: true });
  }
  event(20, 30);
  event(20, 40);
  event(20, 30, 'mouseout');
  event(null, 30);
  event(20, null);
  event(20, 30, 'mousemove', false);
  event(20, 30, 'mousemove', true, false);
  plugin.afterUpdate?.(chart, { mode: 'default' }, { enabled: true });
  plugin.afterUpdate?.(chart, { mode: 'default' }, { enabled: false });
  plugin.afterDestroy?.(chart, {}, {});
});
