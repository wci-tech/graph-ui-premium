import { describe, expect, it } from 'vitest';
import { getAreaConfig } from '@/components/echarts/components/area-chart/area.config';
import type { EChartsDefinition } from '@/components/echarts/ECharts.types';
const colors = {
  series: ['#123456'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#ffffff',
  tooltipText: '#111111',
  tooltipBorder: '#cccccc',
};
const config = (value: Record<string, unknown>) =>
  getAreaConfig({ type: 'area', ...value } as EChartsDefinition);
describe('getAreaConfig', () => {
  it('returns empty options without colors', () => {
    expect(config({})).toEqual({});
    expect(config({ areaChartColors: { ...colors, series: [] } })).toEqual({});
  });
  it('handles missing labels and series', () => {
    expect(config({ areaChartColors: colors })).toMatchObject({ xAxis: { data: [] }, series: [] });
  });
  it('builds basic and custom series', () => {
    expect(
      config({
        areaChartColors: colors,
        appearance: 'basic',
        labels: ['Jan'],
        series: [
          { name: 'A', data: [1] },
          {
            label: 'B',
            data: [2],
            color: '#abcdef',
            pointColor: '#ffffff',
            pointRadius: 4,
            borderWidth: 5,
          },
        ],
      }),
    ).toMatchObject({
      series: [
        { name: 'A', smooth: false, symbolSize: 12, lineStyle: { color: '#123456', width: 3 } },
        { name: 'B', symbolSize: 8, lineStyle: { width: 5, color: '#abcdef' } },
      ],
    });
  });
  it('builds smooth series', () => {
    expect(
      config({
        areaChartColors: colors,
        appearance: 'smooth',
        series: [{ label: 'A', data: [1] }],
      }),
    ).toMatchObject({ series: [{ smooth: true }] });
  });
});
