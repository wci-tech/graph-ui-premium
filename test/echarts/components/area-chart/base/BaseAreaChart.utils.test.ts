import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveAreaChartColors,
  createAreaChartDefinition,
  mergeAreaChartOptions,
} from '@/components/echarts/components/area-chart/base/BaseAreaChart.utils';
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
describe('resolveAreaChartColors', () => {
  it('reads default tokens', () => {
    expect(resolveAreaChartColors(root()).axisText).toBe('#123456');
    expect(resolveAreaChartColors(root(), { series: [] }).series).toHaveLength(
      CHART_COLOR_VARIABLES.length,
    );
  });
  it('resolves overrides and nested variables', () => {
    expect(resolveAreaChartColors(root(), overrides)).toEqual({
      ...overrides,
      series: ['#abcdef', '#ffffff'],
    });
  });
  it('rejects missing required tokens', () => {
    expect(() => resolveAreaChartColors(document.createElement('div'))).toThrow(/Missing required/);
  });
  it('rejects unresolved colors', () => {
    expect(() => resolveAreaChartColors(root(), { series: ['var(--missing)'] })).toThrow(
      /Unable to resolve/,
    );
  });
});
describe('AreaChart definition', () => {
  it('resolves series and explicit colors', () => {
    const element = root();
    const colors = resolveAreaChartColors(element);
    const result = createAreaChartDefinition({
      element,
      colors,
      appearance: 'basic',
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
  });
  it('rejects empty palette', () => {
    const element = root();
    expect(() =>
      createAreaChartDefinition({
        element,
        colors: { ...resolveAreaChartColors(element), series: [] },
        appearance: 'smooth',
        data: { labels: ['Jan'], series: [{ label: 'A', data: [1] }] },
      }),
    ).toThrow(/series color/);
  });
});
describe('mergeAreaChartOptions', () => {
  it('preserves generated options without overrides', () => {
    const generated = {};
    expect(mergeAreaChartOptions(generated)).toBe(generated);
  });
  it('enables crosshair and bold labels', () => {
    expect(
      mergeAreaChartOptions(
        { xAxis: {}, yAxis: {} },
        { crosshair: true, boldLabels: true, showLegend: true },
      ),
    ).toMatchObject({
      xAxis: { axisLabel: { fontWeight: 'bold' } },
      legend: { show: true },
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross', show: true } },
    });
  });
  it('merges axis arrays', () => {
    expect(
      mergeAreaChartOptions(
        { xAxis: [{}, {}], yAxis: {} },
        { boldLabels: false, xAxis: [{}, {}], yAxis: [{}, {}] },
      ),
    ).toMatchObject({
      xAxis: [{ axisLabel: { fontWeight: 'normal' } }, { axisLabel: { fontWeight: 'normal' } }],
    });
    expect(
      mergeAreaChartOptions({ xAxis: [{}, {}] }, { boldLabels: true, xAxis: {} }).xAxis,
    ).toHaveLength(2);
  });
  it.each(['item', 'axis', 'none'] as const)('preserves trigger %s', (trigger) => {
    expect(mergeAreaChartOptions({}, { tooltip: { trigger } })).toMatchObject({
      tooltip: { trigger },
    });
  });
  it.each(['line', 'shadow', 'none', 'cross'] as const)('preserves pointer %s', (type) => {
    expect(mergeAreaChartOptions({}, { tooltip: { axisPointer: { type } } })).toMatchObject({
      tooltip: { axisPointer: { type } },
    });
  });
  it('returns the normalized color when the match has no variable name', () => {
    const element = root();
    const color = 'var(--custom)';
    const originalMatch = String.prototype.match;

    const matchSpy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) {
        return [color];
      }

      return Reflect.apply(originalMatch, this, [pattern]) as RegExpMatchArray | null;
    });

    try {
      const result = resolveAreaChartColors(element, {
        ...overrides,
        series: [`  ${color}  `],
      });

      expect(result.series).toEqual([color]);
    } finally {
      matchSpy.mockRestore();
    }
  });
  it('uses defaults and merges direct axes', () => {
    expect(
      mergeAreaChartOptions(
        {},
        {
          xAxis: { type: 'category' },
          yAxis: { type: 'value' },
          grid: { left: 10 },
          legend: { show: true },
        },
      ),
    ).toMatchObject({
      xAxis: { type: 'category' },
      yAxis: { type: 'value' },
      grid: { left: 10 },
      tooltip: { trigger: 'item', axisPointer: { type: 'line' } },
    });
  });
});
