import { describe, expect, it } from 'vitest';

import { getBarLineConfig } from '@/components/echarts/components/bar-line-chart/barLine.config';
import { BAR_LINE_CHART_CONFIG } from '@/components/echarts/components/bar-line-chart/base/BaseBarLineChart.constants';

type Definition = Parameters<typeof getBarLineConfig>[0];

const colors = {
  series: ['#123456', '#abcdef'],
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

const definition = (overrides: Record<string, unknown> = {}): Definition =>
  ({ type: 'bar-line', barLineChartColors: colors, ...overrides }) as unknown as Definition;

describe('getBarLineConfig', () => {
  it('returns an empty object for missing colors or empty palettes', () => {
    expect(getBarLineConfig(definition({ barLineChartColors: undefined }))).toEqual({});
    expect(getBarLineConfig(definition({ barLineChartColors: { ...colors, series: [] } }))).toEqual(
      {},
    );
  });

  it('creates default settings without labels or series', () => {
    expect(getBarLineConfig(definition())).toMatchObject({
      series: [],
      animationDuration: BAR_LINE_CHART_CONFIG.animationDuration,
      xAxis: { type: 'category', data: [], axisLabel: { fontWeight: 'normal' } },
      yAxis: { type: 'value', axisLabel: { fontWeight: 'normal' } },
      legend: { textStyle: { fontWeight: 'normal' } },
      tooltip: { trigger: 'axis', axisPointer: { show: false, type: 'none' } },
    });
  });

  it('creates bars and aligns the line with trend point colors', () => {
    const result = getBarLineConfig(
      definition({
        labels: ['A', 'B', 'C', 'D', 'E'],
        series: [
          { type: 'bar', label: 'Sales', data: [10, 20, 15, 15] },
          { type: 'line', label: 'Forecast', data: [1, 2, 3, 4, 25] },
        ],
      }),
    );
    expect(result).toMatchObject({
      xAxis: { data: ['A', 'B', 'C', 'D', 'E'] },
      series: [
        {
          id: 'bar-line-bar-Sales',
          name: 'Sales',
          type: 'bar',
          barWidth: 44,
          itemStyle: { color: '#123456', borderWidth: 1, borderRadius: [6, 6, 0, 0] },
        },
        {
          id: 'bar-line-line-Forecast',
          name: 'Forecast',
          type: 'line',
          smooth: true,
          symbolSize: 16,
          data: [
            { value: 10, itemStyle: { color: '#888888' } },
            { value: 20, itemStyle: { color: '#00ff00' } },
            { value: 15, itemStyle: { color: '#ff0000' } },
            { value: 15, itemStyle: { color: '#888888' } },
            { value: 25, itemStyle: { color: '#00ff00' } },
          ],
        },
      ],
    });
  });

  it('creates custom axes, widths, fill gradient and independent basic line data', () => {
    const result = getBarLineConfig(
      definition({
        appearance: 'basic',
        showTrendPoints: false,
        touchBarTop: false,
        boldLabels: true,
        boldLegends: true,
        barWidth: 30,
        series: [
          {
            type: 'bar',
            name: 'Sales',
            data: [10],
            color: '#111111',
            barWidth: 20,
            borderWidth: 2,
            borderRadius: 4,
            yAxisIndex: 1,
          },
          {
            type: 'line',
            name: 'Forecast',
            data: [5],
            color: '#222222',
            borderWidth: 4,
            pointRadius: 3,
            yAxisIndex: 1,
            fill: true,
          },
        ],
      }),
    );
    expect(result).toMatchObject({
      xAxis: { axisLabel: { fontWeight: 'bold' } },
      yAxis: { axisLabel: { fontWeight: 'bold' } },
      legend: { textStyle: { fontWeight: 'bold' } },
      series: [
        {
          name: 'Sales',
          barWidth: 20,
          barMaxWidth: 20,
          yAxisIndex: 1,
          itemStyle: { color: '#111111', borderWidth: 2, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'Forecast',
          smooth: false,
          symbolSize: 6,
          yAxisIndex: 1,
          lineStyle: { width: 4, color: '#222222' },
          areaStyle: { color: { colorStops: [{ offset: 0 }, { offset: 1 }] } },
          blur: { areaStyle: { opacity: 1 } },
          data: [
            {
              value: 5,
              itemStyle: { color: '#222222' },
              emphasis: { itemStyle: { borderWidth: 0 } },
            },
          ],
        },
      ],
    });
  });

  it('falls back to zero for invalid line points and keeps line-only values', () => {
    expect(
      getBarLineConfig(
        definition({
          series: [{ type: 'line', data: [1, null, 'invalid', 2] }],
        }),
      ),
    ).toMatchObject({
      series: [
        {
          id: 'bar-line-line-series',
          data: [{ value: 1 }, { value: 0 }, { value: 0 }, { value: 2 }],
        },
      ],
    });
  });

  it('handles non-array data and unnamed series', () => {
    expect(
      getBarLineConfig(
        definition({
          barWidth: 25,
          series: [{ type: 'bar' }, { type: 'line', data: null }],
        }),
      ),
    ).toMatchObject({
      series: [
        { id: 'bar-line-bar-series', barWidth: 25 },
        { id: 'bar-line-line-series', data: [] },
      ],
    });
  });

  it('uses a fallback trend color for a missing point color', () => {
    expect(
      getBarLineConfig(
        definition({
          barLineChartColors: { ...colors, trendNeutral: undefined },
          series: [{ type: 'line', data: [1] }],
        }),
      ),
    ).toMatchObject({ series: [{ data: [{ itemStyle: { color: '#123456' } }] }] });
  });

  it('handles a missing previous value in sparse numeric data', () => {
    const sparse = [1, 2, 3];
    Reflect.deleteProperty(sparse, '1');
    const result = getBarLineConfig(
      definition({
        series: [{ type: 'line', data: sparse }],
        touchBarTop: false,
      }),
    );
    const series = result['series'] as unknown as { data: unknown[] }[];
    expect(series[0]?.data[0]).toMatchObject({ value: 1, itemStyle: { color: '#888888' } });
    expect(series[0]?.data[2]).toMatchObject({ value: 3, itemStyle: { color: '#888888' } });
  });

  it('rejects an unresolved series color', () => {
    expect(() =>
      getBarLineConfig(
        definition({
          barLineChartColors: { ...colors, series: [''] },
          series: [{ type: 'bar', label: 'A', data: [1] }],
        }),
      ),
    ).toThrow(/Unable to resolve series color/);
  });
});
