import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveHeatmapChartColors,
  createHeatmapChartDefinition,
  mergeHeatmapChartOptions,
} from '@/components/echarts/components/heatmap-chart/base/BaseHeatmapChart.utils';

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
    expect(resolveHeatmapChartColors(root(), { series: ['  #123456  '] }).series).toEqual([
      '#123456',
    ]);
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

type Data = Parameters<typeof createHeatmapChartDefinition>[0]['data'];
const data: Data = {
  xLabels: ['A', 'B'],
  yLabels: ['C', 'D'],
  series: [
    {
      label: 'Heat',
      data: [
        [0, 0, 10],
        { value: [1, 1, 30], color: 'var(--custom)' },
        [0.5, 0, 1],
        [0, 0.5, 1],
        [-1, 0, 1],
        [0, -1, 1],
        [2, 0, 1],
        [0, 2, 1],
        [0, 0, NaN],
      ],
    },
    { name: 'Other', color: '#123456', data: [[1, 0, 25]] },
  ],
};
const input = { element: root(), data, colors, getAccessibleTextColor };
describe('createHeatmapChartDefinition', () => {
  it('filters invalid coordinates and resolves point and series colors', () => {
    const result = createHeatmapChartDefinition(input);
    expect(result).toMatchObject({
      type: 'heatmap',
      xLabels: ['A', 'B'],
      yLabels: ['C', 'D'],
      series: [
        { label: 'Heat', data: [{ value: [0, 0, 10] }, { value: [1, 1, 30], color: '#abcdef' }] },
        { name: 'Other', data: [{ value: [1, 0, 25], color: '#123456' }] },
      ],
      enableHover: true,
      showLabels: true,
      boldLabels: false,
      usePalette: true,
      cellSizeMode: 'equal',
      cellMinSizeRatio: 0.45,
      cellGap: 3,
      cellBorderRadius: 4,
      crosshair: false,
    });
    expect(result.xLabels).not.toBe(data.xLabels);
    expect(result.resolveLabelColor('#ffffff')).toBe('#000000');
  });
  it('supports custom rendering options and resolves native background', () => {
    const result = createHeatmapChartDefinition({
      ...input,
      options: {
        backgroundColor: 'var(--custom)',
        enableHover: false,
        crosshair: true,
        showLabels: false,
        boldLabels: true,
        usePalette: false,
        cellSizeMode: 'value',
        cellMinSizeRatio: 0.2,
        cellGap: -1,
        cellBorderRadius: -1,
      },
    });
    expect(result).toMatchObject({
      enableHover: false,
      crosshair: false,
      showLabels: false,
      boldLabels: true,
      usePalette: false,
      cellSizeMode: 'value',
      cellMinSizeRatio: 0.2,
      cellGap: 0,
      cellBorderRadius: 0,
    });
    expect(createHeatmapLabelColorResolver).toHaveBeenCalledWith(
      input.element,
      getAccessibleTextColor,
      '#abcdef',
    );
    expect(
      createHeatmapChartDefinition({
        ...input,
        options: { chartBackground: '#ffffff', crosshair: true },
      }).crosshair,
    ).toBe(true);
    expect(createHeatmapLabelColorResolver).toHaveBeenCalledWith(
      input.element,
      getAccessibleTextColor,
      '#ffffff',
    );
  });
});
describe('mergeHeatmapChartOptions', () => {
  it('merges default options without overrides', () => {
    expect(mergeHeatmapChartOptions({})).toMatchObject({
      height: 'var(--heatmap-chart-height, 400px)',
      axisPointer: { show: false },
      xAxis: { axisPointer: { show: false } },
      yAxis: { axisPointer: { show: false } },
      visualMap: { inRange: {}, textStyle: {} },
    });
  });
  it('merges native axes, tooltips, visual map, legend and background', () => {
    const axis = {
      axisLabel: { color: '#111' },
      axisLine: { lineStyle: { color: '#222' } },
      axisPointer: { lineStyle: { color: '#333' } },
    };
    const override = {
      axisLabel: { fontSize: 15 },
      axisLine: { lineStyle: { width: 2 } },
      axisPointer: { lineStyle: { width: 3 } },
    };
    const generated = {
      xAxis: axis,
      yAxis: axis,
      grid: { left: 10 },
      visualMap: { inRange: { color: ['red'] }, textStyle: { color: '#444' } },
      tooltip: { textStyle: { color: '#555' } },
      legend: { textStyle: { fontSize: 11 } },
    };
    const actual = mergeHeatmapChartOptions(generated, {
      xAxis: override,
      yAxis: override,
      crosshair: true,
      boldLegends: true,
      chartBackground: '#fff',
      height: 600,
      grid: { right: 20 },
      visualMap: { inRange: { color: ['blue'] } },
      tooltip: { textStyle: { fontSize: 16 } },
      legend: { show: true },
    });
    const expectedAxis = {
      axisLabel: { color: '#111', fontSize: 15 },
      axisLine: { lineStyle: { color: '#222', width: 2 } },
      axisPointer: { show: true, triggerTooltip: false, lineStyle: { color: '#333', width: 3 } },
    };
    expect(actual).toMatchObject({
      backgroundColor: '#fff',
      height: 600,
      xAxis: expectedAxis,
      yAxis: expectedAxis,
      axisPointer: { show: true },
      grid: { left: 10, right: 20 },
      visualMap: { inRange: { color: ['blue'] }, textStyle: { color: '#444', fontWeight: 'bold' } },
      tooltip: { textStyle: { color: '#555', fontSize: 16 } },
      legend: { show: true, textStyle: { color: '#444', fontSize: 11, fontWeight: 'bold' } },
    });
    expect(
      mergeHeatmapChartOptions(generated, {
        enableHover: false,
        crosshair: true,
        boldLegends: false,
        legend: {},
      }),
    ).toMatchObject({
      axisPointer: { show: false, triggerOn: 'none' },
      tooltip: { show: false, triggerOn: 'none' },
      legend: { textStyle: { fontWeight: 'normal' } },
      visualMap: { textStyle: { fontWeight: 'normal' } },
    });
    expect(mergeHeatmapChartOptions(generated, { legend: {} })).toMatchObject({
      legend: { textStyle: { color: '#444' } },
    });
  });
  it('preserves array-shaped native overrides', () => {
    const options = {
      xAxis: [{ type: 'category' }],
      yAxis: [{ type: 'category' }],
      tooltip: [{ show: true }],
      visualMap: [{ min: 0, max: 100 }],
      legend: [{ show: false }],
      grid: [{ left: 2 }],
    } as unknown as NonNullable<Parameters<typeof mergeHeatmapChartOptions>[1]>;
    expect(mergeHeatmapChartOptions({}, options)).toMatchObject(options);
  });
});
