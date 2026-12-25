import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { BAR_LINE_CHART_CONFIG } from '@/components/echarts/components/bar-line-chart/base/BaseBarLineChart.constants';
import {
  resolveBarLineChartColors,
  createBarLineChartDefinition,
  mergeBarLineChartOptions,
} from '@/components/echarts/components/bar-line-chart/base/BaseBarLineChart.utils';

const root = () => {
  const element = document.createElement('div');
  for (const key of [
    ...CHART_COLOR_VARIABLES,
    ...Object.values(CHART_TOKEN_VARIABLES),
    '--wci-chart-green',
    '--wci-chart-red',
  ]) {
    element.style.setProperty(key, '#123456');
  }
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
  trendUp: '#00ff00',
  trendDown: '#ff0000',
  trendNeutral: '#888888',
};

describe('resolveBarLineChartColors', () => {
  it('uses default tokens and empty palettes', () => {
    const expected = {
      series: CHART_COLOR_VARIABLES.map(() => '#123456'),
      axisText: '#123456',
      axisLine: '#123456',
      grid: '#123456',
      tooltipBackground: '#123456',
      tooltipText: '#123456',
      tooltipBorder: '#123456',
      trendUp: '#123456',
      trendDown: '#123456',
      trendNeutral: '#123456',
    };
    expect(resolveBarLineChartColors(root())).toEqual(expected);
    expect(resolveBarLineChartColors(root(), {})).toEqual(expected);
    expect(resolveBarLineChartColors(root(), { series: [] })).toEqual(expected);
  });

  it('resolves custom and nested colors with fallback', () => {
    expect(resolveBarLineChartColors(root(), overrides)).toEqual({
      ...overrides,
      series: ['#abcdef', '#ffffff'],
    });
  });

  it('rejects missing tokens', () => {
    expect(() => resolveBarLineChartColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
  });

  it('rejects unresolved variables', () => {
    expect(() => resolveBarLineChartColors(root(), { series: ['var(--missing)'] })).toThrow(
      /Unable to resolve/,
    );
  });

  it('returns normalized color for a match with a missing variable name', () => {
    const element = root();
    const color = 'var(--custom)';
    const originalMatch = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) return [color];
      return Reflect.apply(originalMatch, this, [pattern]) as RegExpMatchArray | null;
    });

    try {
      expect(
        resolveBarLineChartColors(element, { ...overrides, series: [`  ${color}  `] }).series,
      ).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];
const data = [
  { type: 'bar' as const, label: 'Sales', data: [10, 20, 15, 15] },
  { type: 'line' as const, label: 'Forecast', data: [4, 8, 5, 5, 9] },
];

const setup = () => {
  const element = root();
  return {
    element,
    data: { labels, series: data },
    colors: resolveBarLineChartColors(element, overrides),
    appearance: 'smooth' as const,
    showTrendPoints: true,
    barWidth: BAR_LINE_CHART_CONFIG.barWidth,
    touchBarTop: true,
  };
};

describe('createBarLineChartDefinition', () => {
  it('normalizes defaults and copies labels', () => {
    const result = createBarLineChartDefinition(setup());
    expect(result).toMatchObject({
      type: 'bar-line',
      labels,
      appearance: 'smooth',
      showTrendPoints: true,
      barWidth: BAR_LINE_CHART_CONFIG.barWidth,
      touchBarTop: true,
      boldLabels: false,
      boldLegends: false,
      series: [{ color: '#abcdef' }, { color: '#ffffff' }],
    });
    expect(result.labels).not.toBe(labels);
  });

  it('resolves explicit series color and custom options', () => {
    expect(
      createBarLineChartDefinition({
        ...setup(),
        appearance: 'basic',
        showTrendPoints: false,
        barWidth: 20,
        touchBarTop: false,
        boldLabels: true,
        boldLegends: true,
        data: {
          labels,
          series: [{ type: 'bar', label: 'Sales', data: [1], color: 'var(--custom)' }],
        },
      }),
    ).toMatchObject({
      appearance: 'basic',
      showTrendPoints: false,
      barWidth: 20,
      touchBarTop: false,
      boldLabels: true,
      boldLegends: true,
      series: [{ color: '#abcdef' }],
    });
  });

  it('rejects empty palettes', () => {
    const input = setup();
    expect(() =>
      createBarLineChartDefinition({ ...input, colors: { ...input.colors, series: [] } }),
    ).toThrow(/series color/);
  });
});
describe('mergeBarLineChartOptions', () => {
  it('returns the same generated object without options', () => {
    const generated = {};
    expect(mergeBarLineChartOptions(generated)).toBe(generated);
  });

  it('sets default tooltip and shadow behavior', () => {
    expect(mergeBarLineChartOptions({}, {})).toMatchObject({
      grid: {},
      legend: {},
      tooltip: {
        trigger: 'axis',
        axisPointer: { show: false, type: 'none', snap: true },
      },
    });
  });

  it('merges crosshair, legend, grid, tooltip and native options', () => {
    expect(
      mergeBarLineChartOptions(
        {
          legend: { top: 8 },
          grid: { left: 4 },
          tooltip: { borderWidth: 2, axisPointer: { shadowStyle: { color: '#000' } } },
        },
        {
          crosshair: true,
          showLegend: false,
          legend: { bottom: 4 },
          grid: { right: 8 },
          tooltip: { backgroundColor: '#fff', axisPointer: { shadowStyle: { opacity: 1 } } },
          animation: false,
        },
      ),
    ).toMatchObject({
      animation: false,
      grid: { left: 4, right: 8 },
      legend: { top: 8, bottom: 4, show: false },
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#fff',
        borderWidth: 2,
        axisPointer: { show: true, type: 'cross', snap: true, shadowStyle: { opacity: 1 } },
      },
    });
  });

  it.each(['item', 'axis', 'none'] as const)('supports trigger %s', (trigger) => {
    expect(mergeBarLineChartOptions({}, { tooltip: { trigger } })).toMatchObject({
      tooltip: { trigger },
    });
    expect(mergeBarLineChartOptions({ tooltip: { trigger } }, {})).toMatchObject({
      tooltip: { trigger },
    });
  });

  it.each(['line', 'shadow', 'none', 'cross'] as const)('supports pointer %s', (type) => {
    expect(mergeBarLineChartOptions({}, { tooltip: { axisPointer: { type } } })).toMatchObject({
      tooltip: { axisPointer: { type } },
    });
    expect(mergeBarLineChartOptions({ tooltip: { axisPointer: { type } } }, {})).toMatchObject({
      tooltip: { axisPointer: { type } },
    });
  });

  it('merges legend text styles', () => {
    expect(
      mergeBarLineChartOptions(
        { legend: { textStyle: { color: '#fff' } } },
        { legend: { textStyle: { fontSize: 12 } } },
      ),
    ).toMatchObject({
      legend: { textStyle: { color: '#fff', fontSize: 12 } },
    });
  });

  it('handles array-form native options', () => {
    expect(mergeBarLineChartOptions({ legend: [{}], grid: [{}], tooltip: [{}] }, {})).toMatchObject(
      { legend: {}, grid: {}, tooltip: { trigger: 'axis' } },
    );
  });
});
