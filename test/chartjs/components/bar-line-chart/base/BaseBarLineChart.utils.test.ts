import type { TooltipItem } from 'chart.js';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { BAR_LINE_CHART_CONFIG } from '@/components/chartjs/components/bar-line-chart/base/BaseBarLineChart.constants';
import {
  resolveBarLineChartColors,
  createBarLineChartData,
  createBarLineChartOptions,
} from '@/components/chartjs/components/bar-line-chart/base/BaseBarLineChart.utils';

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
    labels,
    data,
    rootElement: element,
    colors: resolveBarLineChartColors(element, overrides),
    appearance: 'smooth' as const,
    showTrendPoints: true,
    barWidth: BAR_LINE_CHART_CONFIG.barWidth,
    alignLineToBars: true,
  };
};

describe('createBarLineChartData', () => {
  it('creates bars and aligns line values to available bars with trend colors', () => {
    const result = createBarLineChartData(setup());
    expect(result.labels).toEqual(labels);
    expect(result.labels).not.toBe(labels);
    expect(result.datasets).toHaveLength(2);
    expect(result.datasets?.[0]).toMatchObject({
      type: 'bar',
      order: 1,
      data: [10, 20, 15, 15],
      backgroundColor: '#abcdef',
      borderWidth: BAR_LINE_CHART_CONFIG.barBorderWidth,
      barThickness: BAR_LINE_CHART_CONFIG.barWidth,
      borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
    });
    expect(result.datasets?.[1]).toMatchObject({
      type: 'line',
      order: 0,
      data: [10, 20, 15, 15, 9],
      tension: 0.4,
      borderWidth: BAR_LINE_CHART_CONFIG.lineBorderWidth,
      pointRadius: BAR_LINE_CHART_CONFIG.pointRadius,
      pointHoverRadius: BAR_LINE_CHART_CONFIG.pointHoverRadius,
      pointBackgroundColor: ['#888888', '#00ff00', '#ff0000', '#888888', '#ff0000'],
    });
  });

  it('preserves independent values and basic appearance when alignment is disabled', () => {
    const result = createBarLineChartData({
      ...setup(),
      appearance: 'basic',
      showTrendPoints: false,
      alignLineToBars: false,
    });
    expect(result.datasets?.[1]).toMatchObject({
      data: data[1]?.data,
      tension: 0,
      pointBackgroundColor: '#ffffff',
    });
  });

  it('resolves explicit bar and line settings and axes', () => {
    const result = createBarLineChartData({
      ...setup(),
      barWidth: 25,
      data: [
        {
          type: 'bar',
          label: 'Sales',
          data: [1],
          color: 'var(--custom)',
          yAxisID: 'y1',
          barWidth: 18,
          borderWidth: 0,
          borderRadius: 0,
        },
        {
          type: 'line',
          label: 'Forecast',
          data: [2],
          yAxisID: 'y',
          color: '#333333',
          borderWidth: 2,
          tension: 0.7,
          pointRadius: 3,
          pointHoverRadius: 4,
        },
      ],
    });
    expect(result.datasets?.[0]).toMatchObject({
      yAxisID: 'y1',
      barThickness: 18,
      maxBarThickness: 18,
      borderWidth: 0,
      borderRadius: { topLeft: 0, topRight: 0, bottomLeft: 0, bottomRight: 0 },
    });
    expect(result.datasets?.[1]).toMatchObject({
      yAxisID: 'y',
      borderColor: '#333333',
      borderWidth: 2,
      tension: 0.7,
      pointRadius: 3,
      pointHoverRadius: 4,
    });
  });

  it('preserves line data when there is no reference bar', () => {
    expect(
      createBarLineChartData({ ...setup(), data: [{ type: 'line', label: 'A', data: [1, 2] }] })
        .datasets?.[0],
    ).toMatchObject({ data: [1, 2] });
  });

  it('uses the current value when the prior value is missing', () => {
    const sparse = [1, undefined, 3] as unknown as number[];
    expect(
      createBarLineChartData({ ...setup(), data: [{ type: 'line', label: 'A', data: sparse }] })
        .datasets?.[0],
    ).toMatchObject({ pointBackgroundColor: ['#888888', '#888888', '#888888'] });
  });

  it('rejects an empty resolved palette', () => {
    const input = setup();
    expect(() =>
      createBarLineChartData({ ...input, colors: { ...input.colors, series: [] } }),
    ).toThrow(/series color/);
  });
});

type Label = (context: TooltipItem<'bar' | 'line'>) => string;
const tooltipLabel = (options: ReturnType<typeof createBarLineChartOptions>) =>
  (options['plugins'] as unknown as { tooltip: { callbacks: { label: Label } } }).tooltip.callbacks
    .label;

describe('createBarLineChartOptions', () => {
  it('creates default options and formats tooltip values', () => {
    const result = createBarLineChartOptions({ colors: setup().colors });
    expect(result).toMatchObject({
      layout: { padding: { bottom: BAR_LINE_CHART_CONFIG.chartBottomPadding } },
      interaction: { mode: 'nearest', intersect: true },
      scales: {
        x: { grid: { display: false }, ticks: { font: { weight: 'normal' } } },
        y: { beginAtZero: true },
      },
      plugins: {
        legend: { display: true, labels: { font: { weight: 'normal' } } },
        crosshair: { enabled: false },
      },
    });
    const label = tooltipLabel(result);
    expect(
      label({ dataset: { label: 'Sales' }, parsed: { x: 1, y: 12 } } as unknown as TooltipItem<
        'bar' | 'line'
      >),
    ).toBe('Sales: 12');
    expect(label({ dataset: {}, parsed: { x: 2 } } as unknown as TooltipItem<'bar' | 'line'>)).toBe(
      'Dataset: 2',
    );
    expect(label({ dataset: {}, parsed: {} } as unknown as TooltipItem<'bar' | 'line'>)).toBe(
      'Dataset: 0',
    );
  });

  it('merges styling, fonts, crosshair and native options', () => {
    const onClick = vi.fn();
    const result = createBarLineChartOptions({
      colors: setup().colors,
      options: {
        alignLineToBars: false,
        touchBarTop: true,
        crosshair: true,
        boldLabels: true,
        boldLegends: true,
        showLegend: false,
        onClick,
        fontSize: { x: 12, y: 14 },
        layout: { padding: { bottom: 24 } },
        scales: { x: { grid: { display: true } }, y: { ticks: { color: '#fff' } } },
        plugins: { legend: { labels: { color: '#fff' } }, crosshair: { lineWidth: 2 } },
      },
    });
    expect(result).toMatchObject({
      onClick,
      layout: { padding: { bottom: 24 } },
      interaction: { mode: 'index', intersect: false, axis: 'x' },
      scales: {
        x: { grid: { display: true }, ticks: { font: { weight: 'bold', size: 12 } } },
        y: { ticks: { color: '#fff', font: { size: 14 } } },
      },
      plugins: {
        legend: { display: false, labels: { color: '#fff', font: { weight: 'bold' } } },
        crosshair: { enabled: true, lineWidth: 2 },
      },
    });
    expect(result).not.toHaveProperty('alignLineToBars');
    expect(result).not.toHaveProperty('touchBarTop');
  });

  it('accepts empty options and non-record nested configuration', () => {
    const colors = setup().colors;
    expect(createBarLineChartOptions({ colors, options: {} })).toMatchObject({ responsive: true });
    expect(
      createBarLineChartOptions({
        colors,
        options: { plugins: { legend: false }, layout: { padding: 12 } } as unknown as NonNullable<
          Parameters<typeof createBarLineChartOptions>[0]['options']
        >,
      }),
    ).toMatchObject({ plugins: { legend: { display: true } } });
  });
});
