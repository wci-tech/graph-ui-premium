import { expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  RadarChartResolvedColors,
  RadarChartOptions,
} from '@/components/chartjs/components/radar-chart/RadarChart.types';
import {
  resolveRadarChartColors,
  createRadarChartData,
  createRadarChartOptions,
  createRadarCrosshairPlugin,
} from '@/components/chartjs/components/radar-chart/base/BaseRadarChart.utils';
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
it('creates datasets and resolves numeric and alpha options', () => {
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const input = {
    labels: ['A'],
    data: [{ label: 'A', data: [1, NaN] }],
    colors,
    rootElement: element,
  };
  try {
    expect(createRadarChartData(input).datasets?.[0]).toMatchObject({
      data: [1, 0],
      borderColor: 'red',
    });
    for (const color of [
      '#abc',
      '#abcd',
      '#123456',
      '#12345680',
      'rgb(1, 2, 3)',
      'rgba(1, 2, 3, 0.5)',
      'red',
    ]) {
      expect(
        createRadarChartData({
          ...input,
          data: [
            { label: 'A', data: [1], color, pointColor: 'blue', pointRadius: 0, borderWidth: 2 },
          ],
        }).datasets?.[0],
      ).toMatchObject({ borderColor: color, pointBackgroundColor: 'blue', pointHoverRadius: 0 });
    }
    for (const pointRadius of [0, 3])
      createRadarChartData({ ...input, data: [{ label: 'A', data: [1], pointRadius }] });
    createRadarChartData({
      ...input,
      data: [{ label: 'A', data: [1], pointHoverRadius: 4 }],
      options: {
        datasets: { radar: { borderWidth: 2, pointRadius: 3, pointHoverRadius: 4 } },
      } as RadarChartOptions,
    });
    createRadarChartData({
      ...input,
      options: {
        elements: { line: { borderWidth: 2 }, point: { radius: 3, hoverRadius: 4 } },
      } as RadarChartOptions,
    });
    createRadarChartData({
      ...input,
      options: { borderWidth: 2, pointRadius: 3, pointHoverRadius: 4 } as RadarChartOptions,
    });
    spy.mockReturnValue({ fillStyle: '' } as CanvasRenderingContext2D);
    createRadarChartData(input);
    expect(() => createRadarChartData({ ...input, colors: { ...colors, series: [] } })).toThrow(
      'At least one',
    );
  } finally {
    spy.mockRestore();
  }
});
it('creates radial options and tooltip callbacks', () => {
  const input = {
    colors,
    data: [{ label: 'A', data: [-5, 20, NaN] }],
    rootElement: element,
    crosshairColor: 'red',
  };
  const result = createRadarChartOptions(input);
  expect(result).toMatchObject({ responsive: true, scales: { r: { min: -5 } } });
  const plugins = result['plugins'] as unknown as {
    tooltip: { callbacks: { label: (v: unknown) => string } };
  };
  expect(plugins.tooltip.callbacks.label({ dataset: {}, formattedValue: '2' })).toBe('Dataset: 2');
  expect(plugins.tooltip.callbacks.label({ dataset: { label: 'A' }, formattedValue: '2' })).toBe(
    'A: 2',
  );
  for (const events of [[], ['mousemove']])
    expect(
      createRadarChartOptions({
        ...input,
        options: {
          crosshair: true,
          events,
          animation: false,
          layout: { padding: 2 },
          chartBackground: 'red',
          boldLabels: true,
          boldLegends: true,
          showLegend: false,
          plugins: { legend: false, tooltip: false, datalabels: false },
          scales: { r: { ticks: { stepSize: 2 } } },
        } as unknown as RadarChartOptions,
      }),
    ).toMatchObject({
      animation: false,
      layout: { padding: 2 },
      plugins: { radarCrosshair: { enabled: events.length > 0 } },
    });
});
it('draws and clears radar crosshair', () => {
  const plugin = createRadarCrosshairPlugin();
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
  event(20, 31);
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
  event(20, 30, 'mouseout');
  event(null, 30);
  event(20, null);
  event(20, 30, 'mousemove', false);
  event(20, 30, 'mousemove', true, false);
  event(20, 30);
  plugin.afterUpdate?.(chart, { mode: 'default' }, { enabled: true });
  plugin.afterUpdate?.(chart, { mode: 'default' }, { enabled: false });
  plugin.afterDestroy?.(chart, {}, {});
});
