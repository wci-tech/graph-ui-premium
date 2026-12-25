import { expect, it } from 'vitest';
import { getNetworkConfig } from '@/components/echarts/components/network-graph/network.config';
import type { NetworkGraphDefinition } from '@/components/echarts/components/network-graph/base/BaseNetworkGraph.utils';
const colors = {
  series: ['red', 'blue'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
it('builds graph options and escapes tooltip HTML', () => {
  const definition: NetworkGraphDefinition = {
    type: 'network',
    networkGraphColors: colors,
    series: [
      {
        nodes: [
          { name: 'A', color: 'red', symbolSize: 10 },
          { id: '2', name: 'B', value: 2, color: 'blue', symbolSize: 20 },
        ],
        links: [
          { source: 'A', target: '2' },
          { source: '2', target: 'A', value: 2, color: 'red' },
        ],
      },
    ],
  };
  const result = getNetworkConfig(definition as unknown as Parameters<typeof getNetworkConfig>[0]);
  expect(result.series).toMatchObject([{ type: 'graph', layout: 'force', name: 'Network 1' }]);
  const tooltip = result.tooltip as unknown as { formatter: (value: unknown) => string };
  expect(tooltip.formatter(null)).toBe('');
  expect(tooltip.formatter({ dataType: 'node', name: '<A>&' })).toBe('&lt;A&gt;&amp;');
  expect(tooltip.formatter({ dataType: 'node' })).toBe('');
  expect(tooltip.formatter({})).toBe('');
  expect(tooltip.formatter({ data: { source: 'A', target: 'B' } })).toContain('A &gt; B');
  expect(tooltip.formatter({ data: {} })).toContain('&gt;');
  expect(
    getNetworkConfig({
      ...definition,
      chartBackground: 'red',
      options: {
        boldLabels: true,
        showLegend: true,
        roam: false,
        draggable: false,
        animation: false,
        repulsion: 10,
        gravity: 1,
        edgeLength: 20,
        friction: 0.5,
      },
    } as unknown as Parameters<typeof getNetworkConfig>[0]),
  ).toMatchObject({ backgroundColor: 'red', legend: { show: true } });
});

it('uses named series, fallback edge colors and large network repulsion', () => {
  const definition: NetworkGraphDefinition = {
    type: 'network',
    networkGraphColors: { ...colors, series: [] },
    series: [
      {
        label: 'Large',
        nodes: Array.from({ length: 21 }, (_, index) => ({
          name: String(index),
          color: 'red',
          symbolSize: 10,
        })),
        links: [],
      },
    ],
  };
  const result = getNetworkConfig(definition as unknown as Parameters<typeof getNetworkConfig>[0]);
  expect(result.series).toMatchObject([
    { name: 'Large', lineStyle: { color: 'gray' }, force: { repulsion: 50 } },
  ]);
  const tooltip = result.tooltip as unknown as { formatter: (value: unknown) => string };
  expect(tooltip.formatter({ dataType: 'node', name: `"' >` })).toBe('&quot;&#39; &gt;');
});
