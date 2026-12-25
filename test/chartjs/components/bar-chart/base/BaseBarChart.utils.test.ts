import type { TooltipItem } from 'chart.js';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { BAR_CHART_CONFIG } from '@/components/chartjs/components/bar-chart/base/BaseBarChart.constants';
import {
  resolveBarChartColors,
  createBarChartData,
  createBarChartOptions,
} from '@/components/chartjs/components/bar-chart/base/BaseBarChart.utils';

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

describe('createBarChartData', () => {
  it('creates default vertical bars and cycles palette colors', () => {
    const element = root();
    const colors = resolveBarChartColors(element, { series: ['#abcdef'] });

    const result = createBarChartData({
      labels,
      data: [...data, ...data],
      colors,
      rootElement: element,
    });

    expect(result.labels).toEqual(labels);
    expect(result.datasets).toHaveLength(2);
    expect(result.datasets?.[0]).toMatchObject({
      backgroundColor: '#abcdef',
      borderColor: '#abcdef',
      borderWidth: BAR_CHART_CONFIG.borderWidth,
      borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
      borderSkipped: false,
      barThickness: BAR_CHART_CONFIG.barWidth,
      maxBarThickness: BAR_CHART_CONFIG.barWidth,
      categoryPercentage: BAR_CHART_CONFIG.categoryPercentage,
      barPercentage: BAR_CHART_CONFIG.barPercentage,
    });
    expect(result.datasets?.[1]).toMatchObject({ backgroundColor: '#abcdef' });
  });

  it('uses default sizing when options are present but empty', () => {
    const element = root();
    expect(
      createBarChartData({
        labels,
        data,
        colors: resolveBarChartColors(element),
        rootElement: element,
        options: {},
      }).datasets?.[0],
    ).toMatchObject({
      barThickness: BAR_CHART_CONFIG.barWidth,
      categoryPercentage: BAR_CHART_CONFIG.categoryPercentage,
      barPercentage: BAR_CHART_CONFIG.barPercentage,
    });
  });

  it('uses global sizing and horizontal corners', () => {
    const element = root();
    const result = createBarChartData({
      labels,
      data,
      colors: resolveBarChartColors(element),
      rootElement: element,
      options: { horizontal: true, barWidth: 20, categoryPercentage: 0.6, barPercentage: 0.7 },
    });
    expect(result.datasets?.[0]).toMatchObject({
      barThickness: 20,
      maxBarThickness: 20,
      categoryPercentage: 0.6,
      barPercentage: 0.7,
      borderRadius: { topLeft: 0, topRight: 6, bottomLeft: 0, bottomRight: 6 },
    });
  });

  it('prioritizes dataset settings including zero values', () => {
    const element = root();
    const result = createBarChartData({
      labels,
      data: [
        {
          label: 'Sales',
          data: [1, 2],
          color: 'var(--custom)',
          borderRadius: 0,
          borderWidth: 0,
          barWidth: 15,
          maxBarWidth: 30,
          categoryPercentage: 0.4,
          barPercentage: 0.5,
        },
      ],
      colors: resolveBarChartColors(element),
      rootElement: element,
      options: { horizontal: false, barWidth: 20, categoryPercentage: 0.6, barPercentage: 0.7 },
    });
    expect(result.datasets?.[0]).toMatchObject({
      backgroundColor: '#abcdef',
      borderWidth: 0,
      borderRadius: { topLeft: 0, topRight: 0, bottomLeft: 0, bottomRight: 0 },
      barThickness: 15,
      maxBarThickness: 30,
      categoryPercentage: 0.4,
      barPercentage: 0.5,
    });
  });

  it('rejects empty resolved palettes', () => {
    const element = root();
    expect(() =>
      createBarChartData({
        labels,
        data,
        colors: { ...resolveBarChartColors(element), series: [] },
        rootElement: element,
      }),
    ).toThrow(/series color/);
  });
});

type TooltipLabel = (context: TooltipItem<'bar'>) => string;
const getTooltipLabel = (options: ReturnType<typeof createBarChartOptions>): TooltipLabel =>
  (options['plugins'] as unknown as { tooltip: { callbacks: { label: TooltipLabel } } }).tooltip
    .callbacks.label;

describe('createBarChartOptions', () => {
  it('creates vertical defaults and formats y values', () => {
    const result = createBarChartOptions({ colors: resolveBarChartColors(root()) });
    expect(result).toMatchObject({
      indexAxis: 'x',
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'nearest', intersect: true },
      scales: { x: { ticks: { font: { weight: 'normal' } } }, y: { beginAtZero: true } },
      plugins: {
        crosshair: { enabled: false },
        legend: { display: true, labels: { font: { weight: 'normal' } } },
      },
    });
    const label = getTooltipLabel(result);
    expect(label({ dataset: {}, parsed: { x: 3, y: 12 } } as TooltipItem<'bar'>)).toBe(
      'Dataset: 12',
    );
    expect(
      label({ dataset: { label: 'Sales' }, parsed: { x: 3, y: 12 } } as TooltipItem<'bar'>),
    ).toBe('Sales: 12');
  });

  it('merges horizontal options, fonts, plugins and crosshair', () => {
    const onClick = vi.fn();
    const result = createBarChartOptions({
      colors: resolveBarChartColors(root()),
      options: {
        horizontal: true,
        crosshair: true,
        boldLabels: true,
        boldLegends: true,
        showLegend: false,
        fontSize: { x: 12, y: 14 },
        scales: {
          x: { grid: { display: false }, border: { color: '#fff' } },
          y: { grid: { display: true } },
        },
        plugins: { legend: { labels: { color: '#fff' } }, crosshair: { lineWidth: 2 } },
        onClick,
      },
    });
    expect(result).toMatchObject({
      indexAxis: 'y',
      interaction: { mode: 'index', intersect: false },
      onClick,
      scales: {
        x: {
          beginAtZero: true,
          grid: { display: false },
          border: { color: '#fff' },
          ticks: { font: { weight: 'bold', size: 12 } },
        },
        y: { ticks: { font: { weight: 'bold', size: 14 } } },
      },
      plugins: {
        crosshair: { enabled: true, lineWidth: 2 },
        legend: { display: false, labels: { color: '#fff', font: { weight: 'bold' } } },
        tooltip: { mode: 'index' },
      },
    });
    expect(
      getTooltipLabel(result)({
        dataset: { label: 'Sales' },
        parsed: { x: 9, y: 1 },
      } as TooltipItem<'bar'>),
    ).toBe('Sales: 9');
  });

  it('uses defaults for empty or non-record nested options', () => {
    const colors = resolveBarChartColors(root());
    expect(createBarChartOptions({ colors, options: {} })).toMatchObject({ indexAxis: 'x' });
    expect(
      createBarChartOptions({
        colors,
        options: { plugins: { legend: false } } as unknown as NonNullable<
          Parameters<typeof createBarChartOptions>[0]['options']
        >,
      }),
    ).toMatchObject({
      plugins: { legend: { display: true } },
    });
  });
});
