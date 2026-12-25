import type { BubbleSeriesDefinition } from '@/components/echarts/components/bubble-chart/BubbleChart.types';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { BUBBLE_CHART_CONFIG } from '@/components/echarts/components/bubble-chart/base/BaseBubbleChart.constants';
import {
  resolveBubbleChartColors,
  resolveBubbleSizeMultiplier,
  getBubbleDiameter,
  toBubbleValues,
  getBubbleFillColor,
  createBubbleChartDefinition,
  mergeBubbleChartOptions,
} from '@/components/echarts/components/bubble-chart/base/BaseBubbleChart.utils';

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

describe('resolveBubbleChartColors', () => {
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
    expect(resolveBubbleChartColors(root())).toEqual(expected);
    expect(resolveBubbleChartColors(root(), {})).toEqual(expected);
    expect(resolveBubbleChartColors(root(), { series: [] })).toEqual(expected);
  });

  it('resolves custom and nested colors with fallback', () => {
    expect(resolveBubbleChartColors(root(), overrides)).toEqual({
      ...overrides,
      series: ['#abcdef', '#ffffff'],
    });
  });

  it('rejects missing tokens', () => {
    expect(() => resolveBubbleChartColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
  });

  it('rejects unresolved variables', () => {
    expect(() => resolveBubbleChartColors(root(), { series: ['var(--missing)'] })).toThrow(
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
        resolveBubbleChartColors(element, { ...overrides, series: [`  ${color}  `] }).series,
      ).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('BubbleChart point and color utilities', () => {
  it.each([undefined, null, '5', NaN, Infinity, -1, 0])(
    'uses the default multiplier for %s',
    (value) => {
      expect(resolveBubbleSizeMultiplier(value)).toBe(BUBBLE_CHART_CONFIG.sizeMultiplier);
    },
  );

  it('keeps a positive multiplier and calculates non-negative diameters', () => {
    expect(resolveBubbleSizeMultiplier(3)).toBe(3);
    expect(getBubbleDiameter(16, 3)).toBe(12);
    expect(getBubbleDiameter(-4, 3)).toBe(0);
    expect(getBubbleDiameter(0, 3)).toBe(0);
  });

  it('normalizes tuples and objects while rejecting invalid values', () => {
    expect(
      toBubbleValues([
        [1, 2, 3],
        [4, 5, 6, 7],
        { x: 7, y: 8, r: 9 },
        ['x', 2, 3],
        [1, 'y', 3],
        [1, 2, Infinity],
        { x: 'x', y: 2, r: 3 },
        { x: 1, y: 'y', r: 3 },
        { x: 1, y: 2, r: 'r' },
        null,
        undefined,
        1,
        [],
        {},
      ]),
    ).toEqual([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ]);
    expect(toBubbleValues([])).toEqual([]);
  });

  it.each([
    [' #abc ', 'rgba(170, 187, 204, 0.5)'],
    ['#abcd', 'rgba(170, 187, 204, 0.5)'],
    ['#123456', 'rgba(18, 52, 86, 0.5)'],
    ['#123456ff', 'rgba(18, 52, 86, 0.5)'],
    ['rgb(1, 2, 3)', 'rgba(1, 2, 3, 0.5)'],
    ['rgba(1, 2, 3, 0.2)', 'rgba(1, 2, 3, 0.5)'],
    [' blue ', 'blue'],
  ])('resolves fill color %s', (input, expected) => {
    expect(getBubbleFillColor(input, 0.5)).toBe(expected);
  });
});

const series: BubbleSeriesDefinition[] = [{ label: 'Sales', data: [[1, 2, 3]] }];
const setup = () => {
  const element = root();
  return { element, colors: resolveBubbleChartColors(element) };
};

describe('createBubbleChartDefinition', () => {
  it('resolves data series and prioritizes data multiplier', () => {
    const result = createBubbleChartDefinition({
      ...setup(),
      data: { series, sizeMultiplier: 3 },
      series: [],
      sizeMultiplier: 7,
    });
    expect(result).toMatchObject({
      type: 'bubble',
      sizeMultiplier: 3,
      series: [{ label: 'Sales', data: [[1, 2, 3]], color: '#123456' }],
    });
  });

  it('accepts datasets alias, top-level series and no series', () => {
    expect(
      createBubbleChartDefinition({ ...setup(), data: { datasets: series }, sizeMultiplier: 7 }),
    ).toMatchObject({ sizeMultiplier: 7, series: [{ color: '#123456' }] });
    expect(createBubbleChartDefinition({ ...setup(), data: {}, series })).toMatchObject({
      sizeMultiplier: BUBBLE_CHART_CONFIG.sizeMultiplier,
      series: [{ color: '#123456' }],
    });
    expect(createBubbleChartDefinition({ ...setup() })).toMatchObject({ series: [] });
  });

  it('resolves explicit series and border colors', () => {
    expect(
      createBubbleChartDefinition({
        ...setup(),
        series: [
          {
            label: 'Explicit',
            data: [[1, 2, 3]],
            color: 'var(--custom)',
            borderColor: 'var(--nested)',
          },
        ],
      }),
    ).toMatchObject({ series: [{ color: '#abcdef', borderColor: '#abcdef' }] });
  });

  it('rejects empty resolved palette', () => {
    const input = setup();
    expect(() =>
      createBubbleChartDefinition({ ...input, series, colors: { ...input.colors, series: [] } }),
    ).toThrow(/series color/);
  });
});

describe('mergeBubbleChartOptions', () => {
  it('merges defaults even without options and omits absent series', () => {
    const result = mergeBubbleChartOptions({});
    expect(result).toMatchObject({
      height: BUBBLE_CHART_CONFIG.height,
      grid: {},
      legend: { textStyle: { fontWeight: 'normal' } },
      tooltip: { trigger: 'item', axisPointer: { type: 'line', show: false, snap: true } },
      xAxis: { axisLabel: { fontWeight: 'normal' } },
      yAxis: { axisLabel: { fontWeight: 'normal' } },
    });
    expect(result).not.toHaveProperty('series');
    expect(mergeBubbleChartOptions({ series: [] }, {})).toHaveProperty('series', []);
  });

  it('merges titles, axis line styles, fonts, crosshair, tooltip and legend', () => {
    const result = mergeBubbleChartOptions(
      {
        xAxis: { axisLabel: { color: '#111' }, axisLine: { lineStyle: { color: '#222' } } },
        yAxis: { axisTick: { lineStyle: { color: '#333' } } },
        tooltip: { textStyle: { color: '#444' } },
        legend: { textStyle: { color: '#555' } },
      },
      {
        height: 300,
        xAxisTitle: 'X',
        yAxisTitle: 'Y',
        boldLabels: true,
        boldLegends: true,
        crosshair: true,
        showLegend: false,
        fontSize: { x: 12, y: 14 },
        xAxis: { axisLine: { lineStyle: { width: 2 } } },
        yAxis: { axisTick: { lineStyle: { width: 3 } }, nameTextStyle: { color: '#fff' } },
        tooltip: { textStyle: { fontSize: 13 } },
        legend: { textStyle: { fontSize: 11 } },
        series: [],
      },
    );
    expect(result).toMatchObject({
      height: 300,
      grid: { top: 16, bottom: 44, left: 44 },
      legend: { show: false, textStyle: { color: '#555', fontWeight: 'bold', fontSize: 11 } },
      tooltip: {
        trigger: 'axis',
        axisPointer: { show: true, type: 'cross' },
        textStyle: { color: '#444', fontSize: 13 },
      },
      xAxis: {
        name: 'X',
        nameGap: BUBBLE_CHART_CONFIG.axisTitleGap,
        axisLabel: { fontSize: 12, fontWeight: 'bold' },
        axisLine: { lineStyle: { color: '#222', width: 2 } },
        nameTextStyle: { color: '#111', fontSize: 12 },
      },
      yAxis: {
        name: 'Y',
        axisTick: { lineStyle: { color: '#333', width: 3 } },
        nameTextStyle: { color: '#fff', fontSize: 14 },
      },
      series: [],
    });
  });

  it('shows the legend when requested and uses native series overrides', () => {
    expect(
      mergeBubbleChartOptions(
        { series: [{ type: 'scatter', data: [] }] },
        { showLegend: true, series: [] },
      ),
    ).toMatchObject({ legend: { show: true }, series: [] });
  });

  it.each(['item', 'axis', 'none'] as const)('preserves trigger %s', (trigger) => {
    expect(mergeBubbleChartOptions({}, { tooltip: { trigger } })).toMatchObject({
      tooltip: { trigger },
    });
    expect(mergeBubbleChartOptions({ tooltip: { trigger } }, {})).toMatchObject({
      tooltip: { trigger },
    });
  });

  it.each(['line', 'shadow', 'none', 'cross'] as const)('preserves pointer %s', (type) => {
    expect(mergeBubbleChartOptions({}, { tooltip: { axisPointer: { type } } })).toMatchObject({
      tooltip: { axisPointer: { type } },
    });
    expect(mergeBubbleChartOptions({ tooltip: { axisPointer: { type } } }, {})).toMatchObject({
      tooltip: { axisPointer: { type } },
    });
  });
});
