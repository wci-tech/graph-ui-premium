import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveGanttChartColors,
  createGanttChartData,
  createGanttChartOptions,
  getGanttLabels,
  getGanttRanges,
} from '@/components/chartjs/components/gantt-chart/base/BaseGanttChart.utils';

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

describe('Gantt chart data', () => {
  it('converts dates, timestamps and ISO strings into floating bars', () => {
    expect(getGanttLabels(tasks)).toEqual(['Design', 'Build', 'Test']);
    const ranges = [
      [start, start + day],
      [start + day, start + 2 * day],
      [start + 2 * day, start + 3 * day],
    ];
    expect(getGanttRanges(tasks)).toEqual(ranges);
    const result = createGanttChartData({ data: tasks, colors, rootElement: root() });
    expect(result.labels).toEqual(['Design', 'Build', 'Test']);
    expect(result.datasets?.[0]).toMatchObject({
      data: ranges,
      backgroundColor: ['#abcdef', '#abcdef', '#abcdef'],
      borderSkipped: false,
    });
    expect(
      createGanttChartData({ data: [], colors, rootElement: root() }).datasets?.[0],
    ).toMatchObject({ data: [], backgroundColor: [] });
  });
  it('rejects an empty palette for an uncolored task', () => {
    expect(() =>
      createGanttChartData({ data: tasks, colors: { ...colors, series: [] }, rootElement: root() }),
    ).toThrow(/series color/);
  });
});
describe('createGanttChartOptions', () => {
  it('uses default time axis, buffered bounds and hidden legend', () => {
    const result = createGanttChartOptions({ data: tasks, colors });
    expect(result).toMatchObject({
      indexAxis: 'y',
      height: 'var(--gantt-chart-height, 450px)',
      animation: { duration: 1800 },
      scales: {
        x: {
          type: 'time',
          min: start - 3 * day * 0.05,
          max: start + 3 * day * 1.05,
          time: { unit: 'day' },
          ticks: { font: { weight: 'normal' } },
        },
        y: {
          type: 'category',
          labels: ['Design', 'Build', 'Test'],
          ticks: { font: { weight: 'normal' } },
        },
      },
      plugins: {
        legend: { display: false, labels: { font: { weight: 'normal' } } },
        tooltip: { enabled: true },
        crosshair: { enabled: false },
      },
    });
    const callback = (
      result['plugins'] as unknown as {
        tooltip: { callbacks: { label: (context: { raw: unknown }) => string } };
      }
    ).tooltip.callbacks.label;
    expect(callback({ raw: 10 })).toBe('');
    expect(callback({ raw: [start, start + day] })).toBe(
      `Duration: ${new Date(start).toLocaleDateString()} - ${new Date(start + day).toLocaleDateString()}`,
    );
  });
  it('handles empty tasks and equal start/end bounds', () => {
    const empty = createGanttChartOptions({ data: [], colors });
    const x = (empty['scales'] as unknown as { x: Record<string, unknown> }).x;
    expect(x).not.toHaveProperty('min');
    expect(x).not.toHaveProperty('max');
    expect(
      createGanttChartOptions({ data: [{ label: 'Milestone', start, end: start }], colors }),
    ).toMatchObject({ scales: { x: { min: start - day, max: start + day } } });
  });
  it('merges custom axes, font overrides, layout, animation and crosshair', () => {
    const options = {
      height: 600,
      timeUnit: 'month',
      boldLabels: true,
      boldLegends: true,
      crosshair: true,
      animation: { duration: 50 },
      layout: { padding: 12 },
      interaction: { intersect: false },
      scales: {
        x: {
          time: { displayFormats: { month: 'MMM' } },
          grid: { color: 'red' },
          border: { width: 3 },
          ticks: { font: { size: 16 } },
        },
        y: { grid: { display: true }, border: { width: 4 }, ticks: { font: { size: 17 } } },
      },
      plugins: {
        tooltip: false,
        crosshair: { lineWidth: 2 },
        datalabels: { display: true },
        legend: { display: true, labels: { font: { size: 15 } } },
      },
    } as unknown as NonNullable<Parameters<typeof createGanttChartOptions>[0]['options']>;
    expect(createGanttChartOptions({ data: tasks, colors, options })).toMatchObject({
      height: 600,
      animation: { duration: 50, easing: 'easeOutCubic' },
      interaction: { axis: 'y', mode: 'index', intersect: false },
      layout: { padding: 12 },
      scales: {
        x: {
          time: { unit: 'month', displayFormats: { month: 'MMM' } },
          grid: { color: 'red' },
          border: { width: 3 },
          ticks: { font: { weight: 'bold', size: 16 } },
        },
        y: {
          grid: { display: true },
          border: { width: 4 },
          ticks: { font: { weight: 'bold', size: 17 } },
        },
      },
      plugins: {
        crosshair: { enabled: true, lineWidth: 2 },
        tooltip: { enabled: false, mode: 'index', intersect: false },
        legend: { display: true, labels: { font: { weight: 'bold', size: 15 } } },
        datalabels: { display: true },
      },
    });
  });
  it('uses normal weight when custom font objects are provided without bold labels', () => {
    expect(
      createGanttChartOptions({
        data: tasks,
        colors,
        options: {
          scales: { x: { ticks: { font: { size: 10 } } }, y: { ticks: { font: { size: 11 } } } },
        },
      }),
    ).toMatchObject({
      scales: {
        x: { ticks: { font: { weight: 'normal', size: 10 } } },
        y: { ticks: { font: { weight: 'normal', size: 11 } } },
      },
    });
  });
});
