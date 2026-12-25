import type { TooltipItem } from 'chart.js';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { BUBBLE_CHART_CONFIG } from '@/components/chartjs/components/bubble-chart/base/BaseBubbleChart.constants';
import {
  resolveBubbleChartColors,
  resolveBubbleSizeMultiplier,
  getBubbleDiameter,
  toBubbleValues,
  getBubbleFillColor,
  createBubbleChartData,
  createBubbleChartOptions,
} from '@/components/chartjs/components/bubble-chart/base/BaseBubbleChart.utils';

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

const data = [{ label: 'Sales', data: [{ x: 1, y: 2, r: 3 }] }];

describe('createBubbleChartData', () => {
  it('creates default bubble datasets with palette cycling', () => {
    const element = root();
    const colors = resolveBubbleChartColors(element, { series: ['#123456'] });
    const result = createBubbleChartData({
      data: [...data, ...data],
      colors,
      rootElement: element,
    });

    expect(result.datasets).toHaveLength(2);
    expect(result.datasets?.[0]).toMatchObject({
      type: 'bubble',
      label: 'Sales',
      data: data[0]?.data,
      backgroundColor: 'rgba(18, 52, 86, 0.53)',
      borderColor: '#123456',
      borderWidth: BUBBLE_CHART_CONFIG.borderWidth,
      clip: false,
      parsing: true,
    });
    expect(result.datasets?.[1]).toMatchObject({ borderColor: '#123456' });
  });

  it('resolves explicit color, border and zero border width', () => {
    const element = root();
    const result = createBubbleChartData({
      data: [
        {
          label: 'Sales',
          data: [{ x: 1, y: 2, r: 3, value: 9 }],
          color: 'var(--custom)',
          borderColor: 'var(--nested)',
          borderWidth: 0,
        },
      ],
      colors: resolveBubbleChartColors(element),
      rootElement: element,
    });
    expect(result.datasets?.[0]).toMatchObject({
      data: [{ x: 1, y: 2, r: 3, value: 9 }],
      backgroundColor: 'rgba(171, 205, 239, 0.53)',
      borderColor: '#abcdef',
      borderWidth: 0,
    });
  });

  it('rejects empty resolved palettes', () => {
    const element = root();
    expect(() =>
      createBubbleChartData({
        data,
        colors: { ...resolveBubbleChartColors(element), series: [] },
        rootElement: element,
      }),
    ).toThrow(/series color/);
  });
});

type Label = (context: TooltipItem<'bubble'>) => string;
const labelCallback = (options: ReturnType<typeof createBubbleChartOptions>): Label =>
  (options['plugins'] as unknown as { tooltip: { callbacks: { label: Label } } }).tooltip.callbacks
    .label;

describe('createBubbleChartOptions', () => {
  it('creates default chart options and tooltip callback', () => {
    const result = createBubbleChartOptions({ colors: resolveBubbleChartColors(root()) });
    expect(result).toMatchObject({
      height: BUBBLE_CHART_CONFIG.height,
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: BUBBLE_CHART_CONFIG.animationDuration, easing: 'easeOutCubic' },
      interaction: { mode: 'nearest', intersect: true },
      scales: {
        x: { type: 'linear', title: { display: false, font: { weight: 'normal' } } },
        y: { type: 'linear', title: { display: false }, ticks: { font: { weight: 'normal' } } },
      },
      plugins: {
        crosshair: { enabled: false },
        legend: { display: true, labels: { font: { weight: 'normal' } } },
      },
    });
    const label = labelCallback(result);
    const context = (raw: unknown, dataset: { label?: string } = {}) =>
      ({ raw, dataset }) as unknown as TooltipItem<'bubble'>;
    expect(label(context({ x: 1, y: 2, r: 3, value: 9 }, { label: 'Sales' }))).toBe(
      'Sales: X: 1, Y: 2, Value: 9',
    );
    expect(label(context({ x: 1, y: 2, r: 3 }))).toBe('Dataset: X: 1, Y: 2, Value: 3');
    expect(label(context(undefined))).toBe('Dataset');
    expect(label(context({ x: 'bad', y: 2, r: 3 }))).toBe('Dataset');
    expect(label(context({ x: 1, y: 'bad', r: 3 }))).toBe('Dataset');
    expect(label(context({ x: 1, y: 2, r: 'bad' }, { label: 'Sales' }))).toBe('Sales');
  });

  it('merges axis titles, fonts, animation, legend and crosshair', () => {
    const onClick = vi.fn();
    const result = createBubbleChartOptions({
      colors: resolveBubbleChartColors(root()),
      options: {
        height: 300,
        crosshair: true,
        boldLabels: true,
        boldLegends: true,
        showLegend: false,
        xAxisTitle: 'X',
        yAxisTitle: 'Y',
        fontSize: { x: 12, y: 14 },
        onClick,
        animation: { duration: 100 },
        layout: { padding: 8 },
        scales: {
          x: { title: { font: { size: 16 } }, ticks: { font: { size: 18 } } },
          y: { grid: { display: false } },
        },
        plugins: { legend: { labels: { font: { size: 11 } } }, crosshair: { lineWidth: 2 } },
      },
    });
    expect(result).toMatchObject({
      height: 300,
      onClick,
      animation: { duration: 100 },
      layout: { padding: 8 },
      interaction: { intersect: false },
      scales: {
        x: {
          title: { display: true, text: 'X', font: { weight: 'bold', size: 16 } },
          ticks: { font: { size: 18 } },
        },
        y: {
          title: { display: true, text: 'Y', font: { size: 14 } },
          ticks: { font: { size: 14 } },
          grid: { display: false },
        },
      },
      plugins: {
        crosshair: { enabled: true, lineWidth: 2 },
        legend: { display: false, labels: { font: { weight: 'bold', size: 11 } } },
      },
    });
  });

  it('uses defaults for empty and non-record configuration', () => {
    expect(
      createBubbleChartOptions({ colors: resolveBubbleChartColors(root()), options: {} }),
    ).toMatchObject({ height: BUBBLE_CHART_CONFIG.height });
    expect(
      createBubbleChartOptions({
        colors: resolveBubbleChartColors(root()),
        options: { plugins: { legend: false }, animation: false } as unknown as NonNullable<
          Parameters<typeof createBubbleChartOptions>[0]['options']
        >,
      }),
    ).toMatchObject({ plugins: { legend: { display: true } } });
  });
});
