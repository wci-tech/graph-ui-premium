import { describe, expect, it } from 'vitest';

import { getBarConfig } from '@/components/echarts/components/bar-chart/bar.config';
import { BAR_CHART_CONFIG } from '@/components/echarts/components/bar-chart/base/BaseBarChart.constants';

type Definition = Parameters<typeof getBarConfig>[0];

const colors = {
  series: ['#123456', '#abcdef'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};

const definition = (overrides: Record<string, unknown> = {}): Definition =>
  ({ type: 'bar', barChartColors: colors, ...overrides }) as unknown as Definition;

describe('getBarConfig', () => {
  it('returns an empty config with absent or empty colors', () => {
    expect(getBarConfig(definition({ barChartColors: undefined }))).toEqual({});
    expect(getBarConfig(definition({ barChartColors: { ...colors, series: [] } }))).toEqual({});
  });

  it('uses default settings for absent labels, series and width', () => {
    expect(getBarConfig(definition())).toMatchObject({
      series: [],
      xAxis: { type: 'category', data: [], axisLabel: { fontWeight: 'normal' } },
      yAxis: { type: 'value', axisLabel: { fontWeight: 'normal' } },
      legend: { show: true, textStyle: { fontWeight: 'normal' } },
      tooltip: { trigger: 'item', axisPointer: { type: 'line', show: false } },
      animationDuration: BAR_CHART_CONFIG.animationDuration,
    });
  });

  it('creates vertical bars with defaults, palette cycling and name fallback', () => {
    const result = getBarConfig(
      definition({
        labels: ['Jan'],
        series: [
          { label: 'Sales', data: [1] },
          { name: 'Revenue', data: [2] },
          { label: 'Forecast', data: [3] },
          { label: 'Explicit', name: 'Ignored', data: [4], color: '#fff' },
        ],
      }),
    );

    expect(result).toMatchObject({
      xAxis: { type: 'category', data: ['Jan'] },
      yAxis: { type: 'value' },
      series: [
        {
          id: 'bar-series-0',
          name: 'Sales',
          type: 'bar',
          barWidth: BAR_CHART_CONFIG.barWidth,
          itemStyle: { color: '#123456', borderRadius: [6, 6, 0, 0] },
        },
        { name: 'Revenue', itemStyle: { color: '#abcdef' } },
        { name: 'Forecast', itemStyle: { color: '#123456' } },
        { name: 'Explicit', itemStyle: { color: '#fff' } },
      ],
    });
    expect(result['series']).toHaveLength(4);
  });

  it('honors horizontal orientation, explicit width, stack and radius', () => {
    expect(
      getBarConfig(
        definition({
          horizontal: true,
          barWidth: 25,
          boldLabels: true,
          boldLegends: true,
          labels: ['Jan'],
          series: [
            { label: 'Sales', data: [1], stack: 'total', barWidth: 18, borderRadius: 4 },
            { label: 'Revenue', data: [2], stack: 42, barWidth: 'invalid', borderRadius: null },
          ],
        }),
      ),
    ).toMatchObject({
      xAxis: { type: 'value', axisLabel: { fontWeight: 'bold' } },
      yAxis: { type: 'category', axisLabel: { fontWeight: 'bold' } },
      legend: { textStyle: { fontWeight: 'bold' } },
      series: [
        {
          stack: 'total',
          barWidth: 18,
          barMaxWidth: 18,
          itemStyle: { borderRadius: [0, 4, 4, 0] },
        },
        { barWidth: 25, itemStyle: { borderRadius: [0, 6, 6, 0] } },
      ],
    });
  });

  it('uses the default width for non-numeric definition width', () => {
    expect(
      getBarConfig(definition({ barWidth: 'invalid', series: [{ label: 'A', data: [1] }] })),
    ).toMatchObject({ series: [{ barWidth: BAR_CHART_CONFIG.barWidth }] });
  });
});
