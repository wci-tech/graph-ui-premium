import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveLineChartColors,
  createLineChartDefinition,
  mergeLineChartOptions,
} from '@/components/echarts/components/line-chart/base/BaseLineChart.utils';
const root = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
  element.style.setProperty('--custom', '#abcdef');
  element.style.setProperty('--nested', 'var(--custom)');
  return element;
};
const overrides = {
  series: ['var(--nested)', 'var(--missing, #ffffff)'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};
describe('resolveLineChartColors', () => {
  it('resolves defaults and empty palette', () => {
    expect(resolveLineChartColors(root()).axisText).toBe('#123456');
    expect(resolveLineChartColors(root(), { series: [] }).series).toHaveLength(
      CHART_COLOR_VARIABLES.length,
    );
    expect(resolveLineChartColors(root(), {}).axisText).toBe('#123456');
  });
  it('resolves custom colors', () => {
    expect(resolveLineChartColors(root(), overrides)).toEqual({
      ...overrides,
      series: ['#abcdef', '#ffffff'],
    });
  });
  it('rejects missing tokens', () => {
    expect(() => resolveLineChartColors(document.createElement('div'))).toThrow(/Missing required/);
  });
  it('rejects missing variables', () => {
    expect(() => resolveLineChartColors(root(), { series: ['var(--missing)'] })).toThrow(
      /Unable to resolve/,
    );
  });
  it('handles missing regex capture', () => {
    const element = root();
    const color = 'var(--custom)';
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      return String(this) === color && pattern instanceof RegExp
        ? [color]
        : (Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null);
    });
    try {
      expect(
        resolveLineChartColors(element, { ...overrides, series: [`  ${color}  `] }).series,
      ).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});
describe('createLineChartDefinition', () => {
  it('resolves defaults and explicit colors', () => {
    const element = root();
    const colors = resolveLineChartColors(element);
    const result = createLineChartDefinition({
      element,
      colors,
      appearance: 'solid',
      data: {
        labels: ['Jan'],
        series: [
          { label: 'A', data: [1] },
          { label: 'B', data: [2], color: 'var(--custom)', pointColor: '#fff' },
        ],
      },
    });
    expect(result.series[0]).toMatchObject({ color: '#123456', pointColor: '#123456' });
    expect(result.series[1]).toMatchObject({ color: '#abcdef', pointColor: '#fff' });
    expect(result.crosshair).toBe(false);
  });
  it('resolves options', () => {
    const element = root();
    expect(
      createLineChartDefinition({
        element,
        colors: resolveLineChartColors(element),
        appearance: 'smooth',
        data: { labels: [], series: [] },
        options: {
          crosshair: true,
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          fontSize: { x: 12, y: 14 },
          chartBackground: 'var(--custom)',
        },
      }),
    ).toMatchObject({ crosshair: true, showLegend: true, chartBackground: '#abcdef' });
  });
  it('rejects empty palette', () => {
    const element = root();
    expect(() =>
      createLineChartDefinition({
        element,
        colors: { ...resolveLineChartColors(element), series: [] },
        appearance: 'solid',
        data: { labels: ['Jan'], series: [{ label: 'A', data: [1] }] },
      }),
    ).toThrow(/series color/);
  });
});
describe('mergeLineChartOptions', () => {
  it('creates defaults', () => {
    expect(mergeLineChartOptions({})).toMatchObject({
      tooltip: { trigger: 'item' },
      legend: { show: false },
    });
  });
  it('inherits crosshair', () => {
    expect(mergeLineChartOptions({ axisPointer: { show: true } })).toMatchObject({
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    });
  });
  it.each(['item', 'axis', 'none'] as const)('preserves trigger %s', (trigger) => {
    expect(mergeLineChartOptions({}, { tooltip: { trigger } })).toMatchObject({
      tooltip: { trigger },
    });
  });
  it.each(['line', 'shadow', 'none', 'cross'] as const)('resolves pointer %s', (type) => {
    expect(
      mergeLineChartOptions({}, { tooltip: { axisPointer: { type, snap: false } } }),
    ).toMatchObject({
      tooltip: { axisPointer: { type: type === 'cross' ? 'none' : type, snap: false } },
    });
  });
  it('merges arrays and series', () => {
    expect(
      mergeLineChartOptions(
        {
          series: [
            { type: 'line', data: [1] },
            { type: 'line', data: [2] },
          ],
        },
        {
          height: 400,
          legend: [{ show: false }, {}],
          grid: [{}],
          xAxis: [{ axisPointer: { show: true } }, {}],
          yAxis: [{}, {}],
          series: [{ type: 'line', lineStyle: { width: 5 } }],
        },
      ),
    ).toMatchObject({
      height: 400,
      legend: [{ show: false }, { show: true }],
      series: [{ lineStyle: { width: 5 } }, { data: [2] }],
    });
  });
  it('merges direct axes and explicit legend', () => {
    expect(
      mergeLineChartOptions(
        { xAxis: { axisPointer: { show: true } }, legend: { show: true } },
        {
          showLegend: false,
          xAxis: { axisLabel: { color: '#fff' } },
          yAxis: { type: 'value' },
          grid: { left: 10 },
        },
      ),
    ).toMatchObject({
      legend: { show: false },
      xAxis: { axisPointer: { show: true }, axisLabel: { color: '#fff' } },
      grid: { left: 10 },
    });
  });
  it('handles absent generated series with overrides', () => {
    expect(mergeLineChartOptions({}, { series: [{ type: 'line' }] }).series).toEqual([]);
  });
});
