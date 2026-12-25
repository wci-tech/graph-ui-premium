import { expect, it } from 'vitest';
import { getPieConfig } from '@/components/echarts/components/pie-chart/pie.config';
import type { EChartsDefinition } from '@/components/echarts/ECharts.types';
const colors = {
  series: ['red'],
  label: 'black',
  border: 'white',
  crosshair: 'black',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
const config = (value: unknown) => getPieConfig(value as EChartsDefinition);
it('rejects invalid definitions and creates slices', () => {
  expect(config({})).toEqual({});
  expect(config({ pieChartColors: { ...colors, series: [] }, data: [] })).toEqual({});
  expect(config({ pieChartColors: colors, data: null })).toEqual({});
  const result = config({
    pieChartColors: colors,
    labels: ['A', 'B', 'C', 'D'],
    data: [1, -1, NaN],
  });
  const series = (
    result.series as unknown as {
      data: unknown[];
      label: { formatter: (value: unknown) => string };
    }[]
  )[0]!;
  expect(series.data).toEqual([
    { name: 'A', value: 1, itemStyle: { color: 'red' } },
    { name: 'B', value: 0, itemStyle: { color: 'red' } },
    { name: 'C', value: 0, itemStyle: { color: 'red' } },
    { name: 'D', value: 0, itemStyle: { color: 'red' } },
  ]);
  for (const value of [null, {}, { value: 0 }, { value: '1' }, { value: 1 }])
    expect(series.label.formatter(value)).toBe('');
  expect(series.label.formatter({ value: 1, percent: 25 })).toBe('25%');
  expect(
    config({ pieChartColors: colors, data: [], label: 'Custom', chartBackground: 'red' }),
  ).toMatchObject({ backgroundColor: 'red' });
  expect(
    config({
      pieChartColors: { ...colors, series: new Array<string>(1) },
      labels: ['A'],
      data: [1],
    }),
  ).toMatchObject({ series: [{ data: [{ itemStyle: { color: 'white' } }] }] });
});
