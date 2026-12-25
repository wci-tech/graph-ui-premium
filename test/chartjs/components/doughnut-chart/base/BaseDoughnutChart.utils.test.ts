import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { DOUGHNUT_CHART_CONFIG } from '@/components/chartjs/components/doughnut-chart/base/BaseDoughnutChart.constants';
import {
  resolveDoughnutChartColors,
  createDoughnutChartData,
  createDoughnutChartOptions,
} from '@/components/chartjs/components/doughnut-chart/base/BaseDoughnutChart.utils';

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
  border: '#111111',
  legendText: '#222222',
  tooltipBackground: '#333333',
  tooltipText: '#444444',
  tooltipBorder: '#555555',
};
const colors = () => resolveDoughnutChartColors(root(), overrides);
const labels = ['A', 'B', 'C'];
const data = [10, 20, 30];
const series = [
  { label: 'Sales', data },
  { label: 'Forecast', data: [5, 10, 15], color: 'var(--custom)' },
];

describe('resolveDoughnutChartColors', () => {
  it('uses default colors and fallback border', () => {
    const expected = {
      series: CHART_COLOR_VARIABLES.map(() => '#123456'),
      border: '#123456',
      legendText: '#123456',
      tooltipBackground: '#123456',
      tooltipText: '#123456',
      tooltipBorder: '#123456',
    };
    expect(resolveDoughnutChartColors(root())).toEqual(expected);
    expect(resolveDoughnutChartColors(root(), { series: [] })).toEqual(expected);
    expect(resolveDoughnutChartColors(root(), { tooltipBackground: '#fff' }).border).toBe('#fff');
  });

  it('resolves nested variables and fallback colors', () => {
    expect(colors()).toEqual({ ...overrides, series: ['#abcdef', '#ffffff'] });
  });

  it('rejects missing tokens and unresolved colors', () => {
    expect(() => resolveDoughnutChartColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
    expect(() => resolveDoughnutChartColors(root(), { series: ['var(--missing)'] })).toThrow(
      /Unable to resolve/,
    );
  });

  it('returns normalized color for a missing regex capture', () => {
    const element = root();
    const color = 'var(--custom)';
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) return [color];
      return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
    });
    try {
      expect(
        resolveDoughnutChartColors(element, { ...overrides, series: [`  ${color}  `] }).series,
      ).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('createDoughnutChartData', () => {
  it('creates a default dataset and cycles colors', () => {
    const result = createDoughnutChartData({ labels, data, colors: colors() });
    expect(result.labels).toEqual(labels);
    expect(result.datasets?.[0]).toMatchObject({
      label: 'Doughnut',
      data,
      backgroundColor: ['#abcdef', '#ffffff', '#abcdef'],
      borderColor: ['#111111', '#111111', '#111111'],
      borderWidth: DOUGHNUT_CHART_CONFIG.borderWidth,
      hoverOffset: DOUGHNUT_CHART_CONFIG.hoverOffset,
    });
  });

  it('resolves per-series colors when an element is supplied', () => {
    const result = createDoughnutChartData({
      labels,
      data,
      series,
      element: root(),
      colors: colors(),
    });
    expect(result.datasets).toHaveLength(2);
    expect(result.datasets?.[1]).toMatchObject({
      backgroundColor: ['#abcdef', '#abcdef', '#abcdef'],
    });
    expect(
      createDoughnutChartData({ labels, data, series, colors: colors() }).datasets?.[1],
    ).toMatchObject({ backgroundColor: ['var(--custom)', 'var(--custom)', 'var(--custom)'] });
  });

  it('rejects empty or invalid palette entries', () => {
    expect(() =>
      createDoughnutChartData({ labels, data, colors: { ...colors(), series: [] } }),
    ).toThrow(/series color/);
    expect(() =>
      createDoughnutChartData({ labels, data, colors: { ...colors(), series: [''] } }),
    ).toThrow(/Unable to resolve/);
  });
});

describe('createDoughnutChartOptions', () => {
  it('creates default radii, legend and hidden axes', () => {
    expect(createDoughnutChartOptions({ colors: colors() })).toMatchObject({
      height: DOUGHNUT_CHART_CONFIG.height,
      responsive: true,
      maintainAspectRatio: false,
      cutout: DOUGHNUT_CHART_CONFIG.innerRadius,
      radius: DOUGHNUT_CHART_CONFIG.outerRadius,
      scales: { x: { display: false }, y: { display: false } },
      plugins: {
        legend: { display: true, position: 'bottom', labels: { font: { weight: 'normal' } } },
        datalabels: { display: false },
      },
    });
  });

  it.each([
    [40, 90],
    ['50%', '95%'],
  ] as const)('accepts native radii %s %s', (cutout, radius) => {
    expect(
      createDoughnutChartOptions({ colors: colors(), options: { cutout, radius } }),
    ).toMatchObject({ cutout, radius });
  });

  it('prioritizes explicit radii and style options', () => {
    expect(
      createDoughnutChartOptions({
        colors: colors(),
        options: {
          innerRadius: 20,
          outerRadius: 80,
          cutout: 30,
          radius: 90,
          height: 300,
          responsive: false,
          maintainAspectRatio: true,
          showLegend: false,
          boldLabels: true,
          scales: { x: { display: true } },
          plugins: { legend: { position: 'top', labels: { font: { size: 12 } } } },
        },
      }),
    ).toMatchObject({
      cutout: 20,
      radius: 80,
      height: 300,
      responsive: false,
      maintainAspectRatio: true,
      scales: { x: { display: true } },
      plugins: {
        legend: { display: false, position: 'top', labels: { font: { weight: 'bold', size: 12 } } },
      },
    });
  });

  it('supports native legend precedence and scriptable fonts', () => {
    const font = vi.fn(() => ({ size: 12 }));
    expect(
      createDoughnutChartOptions({
        colors: colors(),
        options: {
          boldLegends: false,
          boldLabels: true,
          showLegend: false,
          plugins: { legend: { display: true } },
        },
      }),
    ).toMatchObject({
      plugins: { legend: { display: true, labels: { font: { weight: 'normal' } } } },
    });
    expect(
      createDoughnutChartOptions({
        colors: colors(),
        options: { boldLegends: true, plugins: { legend: { labels: { font } } } },
      }),
    ).toMatchObject({ plugins: { legend: { labels: { font } } } });
  });

  it('allows disabled plugins', () => {
    const plugins = { legend: false, tooltip: false, datalabels: false };
    expect(
      createDoughnutChartOptions({
        colors: colors(),
        options: { plugins } as unknown as NonNullable<
          Parameters<typeof createDoughnutChartOptions>[0]['options']
        >,
      }),
    ).toMatchObject({ plugins });
    expect(createDoughnutChartOptions({ colors: colors(), options: {} })).toHaveProperty(
      'cutout',
      '70%',
    );
  });
});
