import { describe, expect, it } from 'vitest';
import {
  createLineChartDefinition,
  getResolvedLineChartColors,
  isSeriesArray,
} from '@/components/uplot/components/line-chart/base/BaseLineChart.utils';
import {
  LINE_CHART_COLOR_VARIABLES,
  LINE_CHART_FALLBACK_COLORS,
  LINE_CHART_FALLBACK_TOKENS,
  LINE_CHART_TOKEN_VARIABLES,
} from '@/components/uplot/components/line-chart/base/BaseLineChart.constant';

const resolvedColors = getResolvedLineChartColors(null);
const series = [{ label: 'Revenue', data: [10, 20] }];
const labels = ['A', 'B'];

describe('BaseLineChart.utils', () => {
  it('resolves fallback colors without an element or CSS variables', () => {
    const expected = {
      colors: [...LINE_CHART_FALLBACK_COLORS],
      axisColor: LINE_CHART_FALLBACK_TOKENS.axisText,
      gridColor: LINE_CHART_FALLBACK_TOKENS.grid,
      pointFillColor: LINE_CHART_FALLBACK_TOKENS.pointFill,
    };
    expect(resolvedColors).toEqual(expected);
    expect(getResolvedLineChartColors(document.createElement('div'))).toEqual(expected);
  });
  it('resolves CSS variables', () => {
    const element = document.createElement('div');
    for (const key of [...LINE_CHART_COLOR_VARIABLES, ...Object.values(LINE_CHART_TOKEN_VARIABLES)])
      element.style.setProperty(key, ' #123456 ');
    expect(getResolvedLineChartColors(element)).toEqual({
      colors: LINE_CHART_COLOR_VARIABLES.map(() => '#123456'),
      axisColor: '#123456',
      gridColor: '#123456',
      pointFillColor: '#123456',
    });
  });
  it('identifies series arrays', () => {
    expect(isSeriesArray(series)).toBe(true);
    expect(isSeriesArray({ series })).toBe(false);
    expect(isSeriesArray(undefined)).toBe(false);
  });
  it('uses array data and optional labels', () => {
    expect(createLineChartDefinition({ data: series, labels, resolvedColors })).toMatchObject({
      labels,
      series,
      colors: resolvedColors.colors,
    });
    expect(createLineChartDefinition({ data: series, resolvedColors }).labels).toEqual([]);
  });
});
