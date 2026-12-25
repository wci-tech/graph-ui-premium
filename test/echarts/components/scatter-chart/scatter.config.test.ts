import { expect, it } from 'vitest';
import { getScatterConfig } from '@/components/echarts/components/scatter-chart/scatter.config';
import type { ScatterChartDefinition } from '@/components/echarts/components/scatter-chart/base/BaseScatterChart.utils';
const colors = {
  series: ['red'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
it('builds series and escapes tooltip values', () => {
  const item = {
    label: 'A',
    data: [[1, 2]] as [number, number][],
    color: 'red',
    pointColor: 'red',
    pointRadius: 3,
    pointHoverRadius: 5,
    borderWidth: 1,
  };
  const definition = {
    type: 'scatter',
    series: [item, { ...item, pointRadius: 0 }],
    scatterChartColors: colors,
    chartBackground: 'white',
  } as ScatterChartDefinition;
  const build = (value: unknown) =>
    getScatterConfig(value as Parameters<typeof getScatterConfig>[0]);
  expect(build({})).toEqual({});
  expect(build({ ...definition, scatterChartColors: { ...colors, series: [] } })).toEqual({});
  const result = build(definition);
  expect(result.series).toMatchObject([
    { symbol: 'circle', symbolSize: 6 },
    { symbol: 'none', symbolSize: 0 },
  ]);
  const formatter = (result.tooltip as { formatter: (value: unknown) => string }).formatter;
  expect(formatter({ seriesName: '<&>"\'', value: [1, 2] })).toContain('&lt;&amp;&gt;&quot;&#39;');
  expect(formatter([{ value: [null, undefined] }, { value: [1] }, { value: 1 }])).toBe(
    'Data<br/>(-, -)',
  );
  expect(build({ ...definition, chartBackground: undefined })).not.toHaveProperty(
    'backgroundColor',
  );
});
