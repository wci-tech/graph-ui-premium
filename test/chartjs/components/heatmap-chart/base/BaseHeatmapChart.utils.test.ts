import { color } from 'chart.js/helpers';
import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveHeatmapChartColors,
  createHeatmapChartData,
  createHeatmapChartOptions,
  heatmapCrosshairPlugin,
} from '@/components/chartjs/components/heatmap-chart/base/BaseHeatmapChart.utils';

import { createHeatmapLabelColorResolver } from '@/common/utils/heatmapLabelColor.utils';

vi.mock('@/common/utils/heatmapLabelColor.utils', () => ({
  createHeatmapLabelColorResolver: vi.fn(
    () => (fill: string) => (fill === '#ffffff' ? '#000000' : '#ffffff'),
  ),
}));

const root = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)]) {
    element.style.setProperty(key, '#123456');
  }
  element.style.setProperty('--custom', '#abcdef');
  element.style.setProperty('--nested', 'var(--custom)');
  return element;
};
const overrides = {
  series: ['var(--custom)', 'var(--missing, #ffffff)'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};
const colors = resolveHeatmapChartColors(root(), overrides);

describe('resolveHeatmapChartColors', () => {
  it('reads defaults and handles empty and missing palettes', () => {
    const expected = {
      series: CHART_COLOR_VARIABLES.map(() => '#123456'),
      axisText: '#123456',
      axisLine: '#123456',
      grid: '#123456',
      tooltipBackground: '#123456',
      tooltipText: '#123456',
      tooltipBorder: '#123456',
    };
    expect(resolveHeatmapChartColors(root())).toEqual(expected);
    expect(resolveHeatmapChartColors(root(), {})).toEqual(expected);
    expect(resolveHeatmapChartColors(root(), { series: [] })).toEqual(expected);
  });
  it('resolves custom tokens and fallback colors', () => {
    expect(colors).toEqual({ ...overrides, series: ['#abcdef', '#ffffff'] });
    expect(resolveHeatmapChartColors(root(), { series: ['var(--nested)'] }).series).toEqual([
      '#abcdef',
    ]);
  });
  it('rejects missing variables', () => {
    expect(() => resolveHeatmapChartColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
    expect(() => resolveHeatmapChartColors(root(), { series: ['var(--missing)'] })).toThrow();
  });
  it('returns the color if the regular expression has no variable capture', () => {
    const color = 'var(--custom)';
    const element = root();
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) return [color];
      return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
    });
    try {
      expect(resolveHeatmapChartColors(element, { series: [color] }).series).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

const getAccessibleTextColor = vi.fn(() => '#ffffff');

type Point = { x: string; y: string; v: number; color?: string };
type MatrixContext = { dataset: { data: Point[] }; dataIndex: number };
type SizeContext = MatrixContext & { chart: { chartArea?: { width: number; height: number } } };
type Dataset = {
  data: Point[];
  backgroundColor: (context: MatrixContext) => string;
  width: (context: SizeContext) => number;
  height: (context: SizeContext) => number;
};
const points: Point[] = [
  { x: 'A', y: 'B', v: 0 },
  { x: 'A', y: 'B', v: 50 },
  { x: 'A', y: 'B', v: 100 },
  { x: 'A', y: 'B', v: 20, color: 'var(--custom)' },
  { x: 'invalid', y: 'B', v: 10 },
  { x: 'A', y: 'invalid', v: 10 },
  { x: 'A', y: 'B', v: NaN },
];
const input = { element: root(), data: points, xLabels: ['A'], yLabels: ['B'], colors };
const dataset = (result: ReturnType<typeof createHeatmapChartData>) =>
  result.datasets?.[0] as unknown as Dataset;
describe('createHeatmapChartData', () => {
  it('filters invalid cells and resolves explicit or interpolated palette colors', () => {
    const result = createHeatmapChartData(input);
    expect(result.datasets?.[0]).toMatchObject({
      label: 'Heatmap',
      borderWidth: 1,
      borderRadius: 4,
      borderColor: '#333333',
    });
    const item = dataset(result);
    expect(item.data).toEqual([...points.slice(0, 3), { x: 'A', y: 'B', v: 20, color: '#abcdef' }]);
    const context = (dataIndex: number) => ({ dataset: item, dataIndex });
    expect(item.backgroundColor(context(0))).toBe(color('#abcdef').rgbString());
    expect(item.backgroundColor(context(1))).toMatch(/^rgb/);
    expect(item.backgroundColor(context(2))).toBe('#ffffff');
    expect(item.backgroundColor(context(3))).toBe('#abcdef');
    expect(item.backgroundColor(context(99))).toBe(color('#abcdef').rgbString());
    const size = { ...context(1), chart: { chartArea: { width: 100, height: 80 } } };
    expect(item.width(size)).toBe(97);
    expect(item.height(size)).toBe(77);
    expect(item.width({ ...size, chart: {} })).toBe(0);
    expect(item.height({ ...size, chart: {} })).toBe(0);
  });
  it('uses fallback colors and opacity mode', () => {
    const empty = dataset(createHeatmapChartData({ ...input, colors: { ...colors, series: [] } }));
    expect(empty.backgroundColor({ dataset: empty, dataIndex: 0 })).toBe('#222222');
    const single = dataset(
      createHeatmapChartData({ ...input, colors: { ...colors, series: ['#123456'] } }),
    );
    expect(single.backgroundColor({ dataset: single, dataIndex: 1 })).toBe('#123456');
    const alpha = dataset(createHeatmapChartData({ ...input, options: { usePalette: false } }));
    expect(alpha.backgroundColor({ dataset: alpha, dataIndex: 0 })).toContain('0.18');
    expect(alpha.backgroundColor({ dataset: alpha, dataIndex: 2 })).toMatch(/^rgb/);
  });
  it('supports value sizing, clamps dimensions and options', () => {
    const result = createHeatmapChartData({
      ...input,
      label: 'Custom',
      options: { cellSizeMode: 'value', cellMinSizeRatio: 0.2, cellGap: -1, cellBorderRadius: -2 },
    });
    expect(result.datasets?.[0]).toMatchObject({
      label: 'Custom',
      borderWidth: 0,
      borderRadius: 0,
    });
    const item = dataset(result);
    const context = {
      dataset: { data: [{ x: 'A', y: 'B', v: 50 }] },
      chart: { chartArea: { width: 100, height: 80 } },
      dataIndex: 0,
    };
    expect(item.width(context)).toBeCloseTo(60);
    expect(item.height(context)).toBeCloseTo(48);
    expect(item.width({ ...context, dataIndex: 99 })).toBeCloseTo(20);
    expect(item.height({ ...context, dataIndex: 99 })).toBeCloseTo(16);
    const noLabels = dataset(createHeatmapChartData({ ...input, xLabels: [], yLabels: [] }));
    expect(noLabels.width(context)).toBe(0);
    expect(noLabels.height(context)).toBe(0);
    const withGap = dataset(
      createHeatmapChartData({ ...input, options: { cellGap: 200, cellSizeMode: 'value' } }),
    );
    expect(withGap.width(context)).toBe(0);
    expect(withGap.height(context)).toBe(0);
  });
});
describe('createHeatmapChartOptions', () => {
  const args = { element: root(), xLabels: ['A'], yLabels: ['B'], colors, getAccessibleTextColor };
  it('sets defaults and formats labels and tooltips', () => {
    const result = createHeatmapChartOptions(args);
    expect(result).toMatchObject({
      height: 'var(--heatmap-chart-height, 400px)',
      events: ['mousemove', 'mouseout', 'click', 'touchstart', 'touchmove'],
      plugins: {
        legend: { display: false },
        tooltip: { enabled: true },
        datalabels: { display: true },
        heatmapCrosshair: { enabled: false },
      },
    });
    const plugin = result['plugins'] as unknown as {
      tooltip: { callbacks: { title: () => string; label: (context: MatrixContext) => string } };
      datalabels: {
        color: (
          context: MatrixContext & { dataset: { data: Point[]; backgroundColor: () => string } },
        ) => string;
        formatter: (point: Point) => number;
      };
    };
    expect(plugin.tooltip.callbacks.title()).toBe('');
    expect(
      plugin.tooltip.callbacks.label({
        dataset: { data: [{ x: 'A', y: 'B', v: 25 }] },
        dataIndex: 0,
      }),
    ).toBe('A / B: 25');
    expect(plugin.tooltip.callbacks.label({ dataset: { data: [] }, dataIndex: 0 })).toBe(' / : 0');
    expect(plugin.datalabels.formatter({ x: 'A', y: 'B', v: 25 })).toBe(25);
    expect(
      plugin.datalabels.color({
        dataset: { data: [], backgroundColor: () => '#ffffff' },
        dataIndex: 0,
      }),
    ).toBe('#000000');
  });
  it('merges crosshair, font, padding, events and chart background overrides', () => {
    const options = {
      height: 500,
      chartBackground: '#ffffff',
      crosshair: true,
      boldLabels: true,
      boldLegends: true,
      events: ['click'],
      layout: { padding: 8 },
      fontSize: { x: 14, y: 15 },
      plugins: {
        legend: { display: true },
        tooltip: { enabled: false },
        datalabels: { font: { size: 16 } },
        heatmapCrosshair: { width: 2 },
      },
    } as unknown as NonNullable<Parameters<typeof createHeatmapChartOptions>[0]['options']>;
    expect(createHeatmapChartOptions({ ...args, options })).toMatchObject({
      height: 500,
      layout: { padding: 8 },
      events: ['click'],
      scales: {
        x: { ticks: { font: { weight: 'bold', size: 14 } } },
        y: { ticks: { font: { weight: 'bold', size: 15 } } },
      },
      plugins: {
        heatmapCrosshair: { enabled: true, width: 2 },
        legend: { display: true, labels: { font: { weight: 'bold' } } },
        tooltip: { enabled: false },
        datalabels: { font: { weight: 'bold', size: 16 } },
      },
    });
    expect(createHeatmapLabelColorResolver).toHaveBeenCalledWith(
      args.element,
      getAccessibleTextColor,
      '#ffffff',
    );
  });
  it('disables interactions and labels when requested', () => {
    expect(
      createHeatmapChartOptions({
        ...args,
        options: { enableHover: false, crosshair: true, showLabels: false },
      }),
    ).toMatchObject({
      events: [],
      plugins: {
        heatmapCrosshair: { enabled: false },
        tooltip: { enabled: false },
        datalabels: { display: false },
      },
    });
    expect(
      createHeatmapChartOptions({
        ...args,
        options: {
          plugins: { legend: false, tooltip: false, datalabels: false },
        } as unknown as NonNullable<Parameters<typeof createHeatmapChartOptions>[0]['options']>,
      }),
    ).toMatchObject({
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
        datalabels: { display: false },
      },
    });
  });
});
describe('heatmapCrosshairPlugin', () => {
  it('draws enabled crosshairs only with active cells and respects direction flags', () => {
    const draw = heatmapCrosshairPlugin.afterDatasetsDraw as unknown as (chart: unknown) => void;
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
      chartArea: { left: 0, right: 100, top: 0, bottom: 80 },
      getActiveElements: () => [{ element: { getCenterPoint: () => ({ x: 30, y: 40 }) } }],
    };
    draw({ ...chart, options: {} });
    draw({ ...chart, options: { plugins: {} } });
    draw({
      ...chart,
      options: { plugins: { heatmapCrosshair: { enabled: true } } },
      getActiveElements: () => [],
    });
    expect(ctx.save).not.toHaveBeenCalled();
    draw({ ...chart, options: { plugins: { heatmapCrosshair: { enabled: true } } } });
    expect(ctx.moveTo).toHaveBeenCalledWith(0, 40);
    expect(ctx.moveTo).toHaveBeenCalledWith(30, 0);
    expect(ctx.stroke).toHaveBeenCalledTimes(2);
    draw({
      ...chart,
      options: {
        plugins: {
          heatmapCrosshair: {
            enabled: true,
            color: '#123',
            width: 2,
            dash: [1],
            showHorizontal: false,
            showVertical: false,
          },
        },
      },
    });
    expect(ctx.stroke).toHaveBeenCalledTimes(2);
    expect(ctx.setLineDash).toHaveBeenCalledWith([1]);
    expect(ctx.restore).toHaveBeenCalledTimes(2);
  });
});
