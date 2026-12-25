import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { DOUGHNUT_CHART_CONFIG } from '@/components/echarts/components/doughnut-chart/base/BaseDoughnutChart.constants';
import {
  resolveDoughnutChartColors,
  createDoughnutChartDefinition,
  mergeDoughnutChartOptions,
} from '@/components/echarts/components/doughnut-chart/base/BaseDoughnutChart.utils';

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

describe('createDoughnutChartDefinition', () => {
  it('copies labels and resolves optional series colors', () => {
    const result = createDoughnutChartDefinition({
      element: root(),
      data: { labels, series },
      colors: colors(),
    });
    expect(result).toMatchObject({
      type: 'doughnut',
      labels,
      series: [{ label: 'Sales', data }, { color: '#abcdef' }],
    });
    expect(result.labels).not.toBe(labels);
    expect(result).not.toHaveProperty('doughnutChartOptions');
    expect(
      createDoughnutChartDefinition({
        element: root(),
        data: { labels, series },
        colors: colors(),
        options: { innerRadius: 40 },
      }),
    ).toMatchObject({ doughnutChartOptions: { innerRadius: 40 } });
  });
});

describe('mergeDoughnutChartOptions', () => {
  it('uses defaults without overrides', () => {
    expect(mergeDoughnutChartOptions({})).toMatchObject({
      height: DOUGHNUT_CHART_CONFIG.height,
      series: [],
      legend: { textStyle: {} },
      tooltip: { textStyle: {} },
    });
    expect(mergeDoughnutChartOptions({ series: { type: 'pie', data: [] } })).toHaveProperty(
      'series',
      [],
    );
    expect(mergeDoughnutChartOptions({ series: [{ type: 'pie', data: [] }] })).toMatchObject({
      series: [{ type: 'pie', data: [] }],
    });
  });

  it('merges nested series, emphasis and text style', () => {
    expect(
      mergeDoughnutChartOptions(
        {
          series: [
            {
              type: 'pie',
              itemStyle: { borderWidth: 2 },
              label: { color: '#111' },
              labelLine: { show: false },
              emphasis: { label: { fontSize: 18 } },
            },
          ],
          legend: { textStyle: { color: '#222' } },
          tooltip: { textStyle: { color: '#333' } },
        },
        {
          height: 300,
          chartBackground: '#fff',
          showLegend: false,
          boldLegends: true,
          series: {
            type: 'pie',
            itemStyle: { borderColor: '#fff' },
            label: { show: true },
            labelLine: { show: true },
            emphasis: { label: { color: '#444' } },
          },
          legend: { textStyle: { fontSize: 12 } },
          tooltip: { textStyle: { fontSize: 13 } },
        },
      ),
    ).toMatchObject({
      height: 300,
      chartBackground: '#fff',
      backgroundColor: '#fff',
      series: [
        {
          itemStyle: { borderWidth: 2, borderColor: '#fff' },
          label: { color: '#111', show: true },
          labelLine: { show: true },
          emphasis: { label: { fontSize: 18, color: '#444' } },
        },
      ],
      legend: { show: false, textStyle: { color: '#222', fontWeight: 'bold', fontSize: 12 } },
      tooltip: { textStyle: { color: '#333', fontSize: 13 } },
    });
  });

  it('supports CSS variable backgrounds and array series overrides', () => {
    const result = mergeDoughnutChartOptions(
      { series: [{ type: 'pie' }] },
      {
        series: [{ type: 'pie', name: 'Override' }],
        chartBackground: 'var(--custom)',
        boldLabels: false,
      },
    );
    expect(result).toMatchObject({
      chartBackground: 'var(--custom)',
      series: [{ name: 'Override' }],
      legend: { textStyle: { fontWeight: 'normal' } },
    });
    expect(result).not.toHaveProperty('backgroundColor');
    expect(
      mergeDoughnutChartOptions({}, { chartBackground: '#fff', backgroundColor: '#000' }),
    ).toHaveProperty('backgroundColor', '#000');
    expect(mergeDoughnutChartOptions({}, { boldLabels: true })).toMatchObject({
      legend: { textStyle: { fontWeight: 'bold' } },
    });
  });
});
