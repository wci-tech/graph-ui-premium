import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { BAR_CHART_CONFIG } from '@/components/echarts/components/bar-chart/base/BaseBarChart.constants';
import {
  resolveBarChartColors,
  createBarChartDefinition,
  mergeBarChartOptions,
} from '@/components/echarts/components/bar-chart/base/BaseBarChart.utils';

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
  series: ['var(--nested)', 'var(--missing, #ffffff)'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};

describe('resolveBarChartColors', () => {
  it('uses default tokens and empty palettes', () => {
    const expected = {
      series: CHART_COLOR_VARIABLES.map(() => '#123456'),
      axisText: '#123456',
      axisLine: '#123456',
      grid: '#123456',
      tooltipBackground: '#123456',
      tooltipText: '#123456',
      tooltipBorder: '#123456',
    };
    expect(resolveBarChartColors(root())).toEqual(expected);
    expect(resolveBarChartColors(root(), {})).toEqual(expected);
    expect(resolveBarChartColors(root(), { series: [] })).toEqual(expected);
  });

  it('resolves custom and nested colors with fallback', () => {
    expect(resolveBarChartColors(root(), overrides)).toEqual({
      ...overrides,
      series: ['#abcdef', '#ffffff'],
    });
  });

  it('rejects missing tokens', () => {
    expect(() => resolveBarChartColors(document.createElement('div'))).toThrow(/Missing required/);
  });

  it('rejects unresolved variables', () => {
    expect(() => resolveBarChartColors(root(), { series: ['var(--missing)'] })).toThrow(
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
        resolveBarChartColors(element, { ...overrides, series: [`  ${color}  `] }).series,
      ).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

const labels = ['Jan', 'Feb'];
const data = [{ label: 'Revenue', data: [12, 24] }];

describe('createBarChartDefinition', () => {
  it('creates default labels, colors and series', () => {
    const element = root();
    const colors = resolveBarChartColors(element);
    const result = createBarChartDefinition({
      element,
      data: {
        labels,
        series: [...data, { label: 'Forecast', data: [1, 2], color: 'var(--custom)' }],
      },
      colors,
      horizontal: false,
      barWidth: BAR_CHART_CONFIG.barWidth,
    });
    expect(result).toMatchObject({
      type: 'bar',
      labels,
      horizontal: false,
      barWidth: BAR_CHART_CONFIG.barWidth,
      boldLabels: false,
      boldLegends: false,
      barChartColors: colors,
      series: [{ color: '#123456' }, { color: '#abcdef' }],
    });
    expect(result.labels).not.toBe(labels);
  });

  it('supports explicit horizontal and bold options', () => {
    const element = root();
    expect(
      createBarChartDefinition({
        element,
        data: { labels, series: data },
        colors: resolveBarChartColors(element),
        horizontal: true,
        barWidth: 20,
        boldLabels: true,
        boldLegends: true,
      }),
    ).toMatchObject({ horizontal: true, barWidth: 20, boldLabels: true, boldLegends: true });
  });

  it('rejects empty resolved palettes', () => {
    const element = root();
    expect(() =>
      createBarChartDefinition({
        element,
        data: { labels, series: data },
        colors: { ...resolveBarChartColors(element), series: [] },
        horizontal: false,
        barWidth: 20,
      }),
    ).toThrow(/series color/);
  });
});

describe('mergeBarChartOptions', () => {
  it('returns the same generated object without options', () => {
    const generated = {};
    expect(mergeBarChartOptions(generated)).toBe(generated);
  });

  it('sets default tooltip and shadow behavior', () => {
    expect(mergeBarChartOptions({}, {})).toMatchObject({
      grid: {},
      legend: {},
      tooltip: {
        trigger: 'item',
        axisPointer: {
          show: false,
          type: 'line',
          snap: true,
          shadowStyle: { color: 'transparent', opacity: 0 },
        },
      },
    });
  });

  it('merges crosshair, legend, grid, tooltip and native options', () => {
    expect(
      mergeBarChartOptions(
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
        axisPointer: {
          show: true,
          type: 'cross',
          snap: true,
          shadowStyle: { color: 'transparent', opacity: 0 },
        },
      },
    });
  });

  it.each(['item', 'axis', 'none'] as const)('supports trigger %s', (trigger) => {
    expect(mergeBarChartOptions({}, { tooltip: { trigger } })).toMatchObject({
      tooltip: { trigger },
    });
    expect(mergeBarChartOptions({ tooltip: { trigger } }, {})).toMatchObject({
      tooltip: { trigger },
    });
  });

  it.each(['line', 'shadow', 'none', 'cross'] as const)('supports pointer %s', (type) => {
    expect(mergeBarChartOptions({}, { tooltip: { axisPointer: { type } } })).toMatchObject({
      tooltip: { axisPointer: { type } },
    });
    expect(mergeBarChartOptions({ tooltip: { axisPointer: { type } } }, {})).toMatchObject({
      tooltip: { axisPointer: { type } },
    });
  });

  it('handles array-form native options', () => {
    expect(mergeBarChartOptions({ legend: [{}], grid: [{}], tooltip: [{}] }, {})).toMatchObject({
      legend: {},
      grid: {},
      tooltip: { trigger: 'item' },
    });
  });
});
