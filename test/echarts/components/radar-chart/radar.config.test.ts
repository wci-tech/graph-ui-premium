import { expect, it } from 'vitest';
import {
  getRadarConfig,
  getRadarPointSymbolSize,
  getRadarPointHoverSymbolSize,
} from '@/components/echarts/components/radar-chart/radar.config';
import type { EChartsDefinition } from '@/components/echarts/ECharts.types';
const colors = {
  series: ['red'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
const config = (v: unknown) => getRadarConfig(v as EChartsDefinition);
it('creates radar options, ranges and symbols', () => {
  expect(config({})).toEqual({});
  expect(config({ radarChartColors: { ...colors, series: [] } })).toEqual({});
  expect(config({ radarChartColors: colors })).toMatchObject({ series: [{ data: [] }] });
  expect(getRadarPointSymbolSize()).toBeGreaterThan(0);
  expect(getRadarPointHoverSymbolSize()).toBeGreaterThan(0);
  expect(
    config({
      radarChartColors: colors,
      labels: ['A'],
      series: [
        { label: 'A', color: 'red', data: [-2, 20, NaN] },
        { name: 'B', color: 'red', pointColor: 'blue', pointRadius: 0, borderWidth: 2, data: [1] },
        { color: 'red', data: [1] },
      ],
      showLegend: false,
      boldLabels: true,
      boldLegends: true,
      chartBackground: 'white',
    }),
  ).toMatchObject({
    backgroundColor: 'white',
    radar: { indicator: [{ name: 'A', min: -2 }] },
    series: [{ data: [{ name: 'A' }, { name: 'B', symbolSize: 0 }, { name: 'Series 3' }] }],
  });
});
