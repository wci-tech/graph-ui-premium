import { expect, it } from 'vitest';
import { getScatterLineConfig } from '@/components/echarts/components/scatter-line-chart/scatterLine.config';
import type { ScatterLineChartDefinition } from '@/components/echarts/components/scatter-line-chart/base/BaseScatterLineChart.utils';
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
    type: 'scatter-line',
    series: [item, { ...item, pointRadius: 0 }],
    appearance: 'smooth',
    scatterLineChartColors: colors,
    chartBackground: 'white',
  } as ScatterLineChartDefinition;
  const build = (value: unknown) =>
    getScatterLineConfig(value as Parameters<typeof getScatterLineConfig>[0]);
  const result = build(definition);
  expect(result.series).toMatchObject([
    { symbol: 'circle', symbolSize: 6 },
    { symbol: 'none', symbolSize: 0 },
  ]);
  const formatter = (result.tooltip as { formatter: (value: unknown) => string }).formatter;
  expect(formatter({ seriesName: '<&>"\'', value: [1, 2] })).toContain('&lt;&amp;&gt;&quot;&#39;');
  expect(formatter([{ value: [null, undefined] }, { value: [1] }, { value: 1 }])).toBe(
    'Data: (-, -)<br/>Data: (-, -)<br/>Data: (-, -)',
  );
  expect(
    build({ ...definition, appearance: 'basic', chartBackground: undefined }),
  ).not.toHaveProperty('backgroundColor');
});
