import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveGanttChartColors,
  createGanttChartDefinition,
  mergeGanttChartOptions,
} from '@/components/echarts/components/gantt-chart/base/BaseGanttChart.utils';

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
const colors = resolveGanttChartColors(root(), overrides);

describe('resolveGanttChartColors', () => {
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
    expect(resolveGanttChartColors(root())).toEqual(expected);
    expect(resolveGanttChartColors(root(), {})).toEqual(expected);
    expect(resolveGanttChartColors(root(), { series: [] })).toEqual(expected);
  });
  it('resolves custom tokens and fallback colors', () => {
    expect(colors).toEqual({ ...overrides, series: ['#abcdef', '#ffffff'] });
    expect(resolveGanttChartColors(root(), { series: ['  #123456  '] }).series).toEqual([
      '#123456',
    ]);
    expect(resolveGanttChartColors(root(), { series: ['var(--nested)'] }).series).toEqual([
      '#abcdef',
    ]);
  });
  it('rejects missing variables', () => {
    expect(() => resolveGanttChartColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
    expect(() => resolveGanttChartColors(root(), { series: ['var(--missing)'] })).toThrow();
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
      expect(resolveGanttChartColors(element, { series: [color] }).series).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

const day = 86400000;
const start = Date.parse('2026-01-01T00:00:00Z');
const tasks = [
  { label: 'Design', start, end: new Date(start + day) },
  { label: 'Build', start: '2026-01-02T00:00:00Z', end: start + 2 * day, color: 'var(--custom)' },
  { label: 'Test', start: new Date(start + 2 * day), end: start + 3 * day },
];

describe('createGanttChartDefinition', () => {
  it('resolves task colors and preserves data', () => {
    const definition = createGanttChartDefinition({ element: root(), data: tasks, colors });
    expect(definition).toEqual({
      type: 'gantt',
      data: tasks.map((task) => ({ ...task, color: '#abcdef' })),
      ganttChartColors: colors,
    });
    expect(definition.data).not.toBe(tasks);
    const options = { timeUnit: 'week', boldLabels: true } as const;
    expect(
      createGanttChartDefinition({ element: root(), data: tasks, colors, options })
        .ganttChartOptions,
    ).toBe(options);
  });
  it('rejects empty and invalid palettes', () => {
    expect(() =>
      createGanttChartDefinition({ element: root(), data: [], colors: { ...colors, series: [] } }),
    ).toThrow(/series color is required/);
    expect(() =>
      createGanttChartDefinition({
        element: root(),
        data: tasks,
        colors: { ...colors, series: [''] },
      }),
    ).toThrow(/Unable to resolve series color/);
  });
});
describe('mergeGanttChartOptions', () => {
  it('merges defaults without overrides or generated series', () => {
    const result = mergeGanttChartOptions({});
    expect(result).toMatchObject({
      height: 'var(--gantt-chart-height, 450px)',
      grid: {},
      tooltip: { textStyle: {} },
      toolbox: {},
    });
    expect(result).not.toHaveProperty('series');
    expect(result).not.toHaveProperty('dataZoom');
  });
  it('preserves nested generated styles and merges custom options', () => {
    const axis = {
      axisLabel: { color: '#123' },
      axisLine: { lineStyle: { color: '#234' } },
      axisTick: { lineStyle: { color: '#345' } },
      splitLine: { lineStyle: { color: '#456' } },
    };
    const custom = {
      axisLabel: { fontSize: 15 },
      axisLine: { lineStyle: { width: 2 } },
      axisTick: { lineStyle: { width: 3 } },
      splitLine: { lineStyle: { width: 4 } },
    };
    const generated = {
      grid: { left: 20 },
      xAxis: axis,
      yAxis: axis,
      tooltip: { axisPointer: { lineStyle: { color: 'red' } }, textStyle: { color: '#111' } },
      legend: { textStyle: { color: '#222' } },
      toolbox: { show: false },
      dataZoom: [{ type: 'slider' as const }],
      series: [{ type: 'bar' as const, data: [1] }],
    };
    const result = mergeGanttChartOptions(generated, {
      grid: { right: 30 },
      xAxis: custom,
      yAxis: custom,
      height: 600,
      crosshair: true,
      boldLegends: true,
      legend: { show: true },
      tooltip: { axisPointer: { lineStyle: { width: 2 } }, textStyle: { fontSize: 12 } },
      toolbox: { show: true },
      dataZoom: [{ type: 'inside' }],
      series: [{ type: 'bar', data: [2] }],
    });
    const expectedAxis = {
      axisLabel: { color: '#123', fontSize: 15 },
      axisLine: { lineStyle: { color: '#234', width: 2 } },
      axisTick: { lineStyle: { color: '#345', width: 3 } },
      splitLine: { lineStyle: { color: '#456', width: 4 } },
    };
    expect(result).toMatchObject({
      height: 600,
      grid: { left: 20, right: 30 },
      xAxis: expectedAxis,
      yAxis: expectedAxis,
      legend: { show: true, textStyle: { color: '#222', fontWeight: 'bold' } },
      tooltip: {
        trigger: 'axis',
        axisPointer: { show: true, type: 'cross', axis: 'y', snap: false },
        textStyle: { color: '#111', fontSize: 12 },
      },
      toolbox: { show: true },
      dataZoom: [{ type: 'inside' }],
      series: [{ data: [2] }],
    });
    expect(mergeGanttChartOptions(generated, { legend: {}, boldLegends: false })).toMatchObject({
      legend: { textStyle: { fontWeight: 'normal' } },
      series: generated.series,
      dataZoom: generated.dataZoom,
    });
    expect(mergeGanttChartOptions(generated, { legend: {} })).toMatchObject({
      legend: { textStyle: { color: '#222' } },
    });
  });
  it('passes through array-shaped native overrides', () => {
    const options = {
      legend: [{ show: true }],
      grid: [{ left: 10 }],
      xAxis: [{ type: 'value' }],
      yAxis: [{ type: 'category' }],
      tooltip: [{ show: true }],
      toolbox: [{ show: false }],
    } as unknown as NonNullable<Parameters<typeof mergeGanttChartOptions>[1]>;
    expect(mergeGanttChartOptions({}, options)).toMatchObject(options);
  });
});
