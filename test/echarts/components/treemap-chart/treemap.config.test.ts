import { describe, expect, it } from 'vitest';
import { getTreemapConfig } from '@/components/echarts/components/treemap-chart/treemap.config';
import { createTreemapChartDefinition } from '@/components/echarts/components/treemap-chart/base/BaseTreemapChart.utils';
const colors = {
  series: ['red'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
const definition = createTreemapChartDefinition({
  element: document.createElement('div'),
  colors,
  resolveLabelColor: () => 'white',
  data: { series: [{ label: 'Sales', data: [{ name: 'A', value: 10 }] }] },
});
const config = (value: unknown = definition) =>
  getTreemapConfig(value as Parameters<typeof getTreemapConfig>[0]);
type Native = {
  series: { label: { formatter: (params: unknown) => string } }[];
  tooltip: { formatter: (params: unknown) => string };
};
const native = (value: unknown = definition) => config(value) as unknown as Native;
describe('getTreemapConfig', () => {
  it('handles missing colors and default configuration', () => {
    expect(config({})).toEqual({});
    expect(config({ ...definition, treemapChartColors: { ...colors, series: [] } })).toEqual({});
    expect(config()).toMatchObject({
      animation: true,
      series: [{ type: 'treemap', name: 'Sales', bottom: 0, label: { fontWeight: 'normal' } }],
    });
    expect(
      config({
        ...definition,
        chartBackground: 'red',
        showBreadcrumb: true,
        boldLabels: true,
        leafDepth: null,
      }),
    ).toMatchObject({
      backgroundColor: 'red',
      series: [{ bottom: 32, label: { fontWeight: 'bold' }, upperLabel: { fontWeight: 'bold' } }],
    });
    expect(native({ ...definition, leafDepth: null }).series[0]).not.toHaveProperty('leafDepth');
  });
  it('formats labels and filters invalid or small values', () => {
    const format = native({ ...definition, minimumLabelValue: 5, valueSuffix: '%' }).series[0]!
      .label.formatter;
    expect(format({ name: 'A', value: 10 })).toBe('A\n10%');
    expect(format({ value: [10, 2] })).toBe('\n10%');
    expect(format({ value: 1 })).toBe('');
    expect(format({ value: NaN })).toBe('');
    expect(format({ value: [] })).toBe('');
    expect(
      native({
        ...definition,
        minimumLabelValue: 0,
        valueFormatter: (v: number) => `v=${v}`,
      }).series[0]!.label.formatter({ name: 'A', value: 10 }),
    ).toBe('A\nv=10');
  });
  it('formats tooltip paths, escapes HTML and supports hidden values', () => {
    const format = native({ ...definition, valueSuffix: '%' }).tooltip.formatter;
    expect(format(null)).toBe('');
    expect(format('x')).toBe('');
    expect(
      format({
        name: '&<>"\'',
        value: [10],
        treePathInfo: [{ name: 'root' }, { name: 'G&' }, {}, { name: 'leaf' }],
      }),
    ).toContain('G&amp;');
    expect(format({ name: '&<>"\'', value: 10 })).toContain('&amp;&lt;&gt;&quot;&#039;');
    expect(format({ value: 10 })).toContain('Value: 10%');
    expect(format({ value: NaN })).not.toContain('Value:');
    expect(
      native({ ...definition, showTooltipValue: false }).tooltip.formatter({ value: 10 }),
    ).not.toContain('Value:');
  });
});
