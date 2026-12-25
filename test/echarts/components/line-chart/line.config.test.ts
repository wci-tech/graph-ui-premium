import { describe, expect, it } from 'vitest';
import { getLineConfig } from '@/components/echarts/components/line-chart/line.config';
import type { EChartsDefinition } from '@/components/echarts/ECharts.types';
const colors = {
  series: ['#123456'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#ffffff',
  tooltipText: '#111111',
  tooltipBorder: '#444444',
};
describe('getLineConfig', () => {
  it('handles missing and empty colors', () => {
    expect(getLineConfig({ type: 'line' } as EChartsDefinition)).toEqual({});
    expect(
      getLineConfig({
        type: 'line',
        lineChartColors: { ...colors, series: [] },
      } as EChartsDefinition),
    ).toEqual({});
  });
  it('handles missing series and labels', () => {
    expect(
      getLineConfig({ type: 'line', lineChartColors: colors } as EChartsDefinition),
    ).toMatchObject({ series: [], xAxis: { data: [] } });
  });
  it.each(['solid', 'smooth', 'dashed', 'dotted', 'stepped'] as const)(
    'creates %s series',
    (appearance) => {
      const result = getLineConfig({
        type: 'line',
        lineChartColors: colors,
        appearance,
        labels: ['Jan'],
        series: [
          { label: 'A', data: [1] },
          {
            name: 'B',
            data: [2],
            color: '#abcdef',
            pointColor: '#ffffff',
            pointRadius: 0,
            borderWidth: 5,
          },
        ],
        crosshair: true,
        showLegend: true,
        boldLabels: true,
        boldLegends: true,
        fontSize: { x: 12, y: 14 },
        chartBackground: '#ffffff',
      } as EChartsDefinition);
      expect(result).toMatchObject({
        backgroundColor: '#ffffff',
        tooltip: { trigger: 'axis' },
        series: [
          {
            name: 'A',
            smooth: appearance === 'smooth' ? 0.4 : false,
            lineStyle: {
              color: '#123456',
              type: appearance === 'dashed' || appearance === 'dotted' ? appearance : 'solid',
            },
          },
          { name: 'B', showSymbol: false, lineStyle: { width: 5, color: '#abcdef' } },
        ],
      });
    },
  );
});
