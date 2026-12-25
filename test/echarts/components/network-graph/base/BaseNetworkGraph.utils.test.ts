import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveNetworkGraphColors,
  createNetworkGraphDefinition,
  mergeNetworkGraphOptions,
} from '@/components/echarts/components/network-graph/base/BaseNetworkGraph.utils';
import type { NetworkGraphData } from '@/components/echarts/components/network-graph/NetworkGraph.types';
const data: NetworkGraphData = {
  series: [
    {
      nodes: [{ name: 'A' }, { id: 2, name: 'B', value: 4, symbolSize: 20, color: '#abc' }],
      links: [
        { source: 1, target: 2 },
        { source: 2, target: 1, value: 3, color: '#def' },
      ],
    },
  ],
};
const element = document.createElement('div');
const setup = () => {
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
  return resolveNetworkGraphColors(element);
};
describe('NetworkGraph utilities', () => {
  it('requires theme tokens', () => {
    expect(() => resolveNetworkGraphColors(document.createElement('div'))).toThrow();
  });
  it('resolves defaults, overrides, nested variables and fallbacks', () => {
    element.style.setProperty('--nested', 'var(--missing, red)');
    const colors = setup();
    expect(
      resolveNetworkGraphColors(element, { ...colors, series: [' var(--nested) ', 'blue'] }).series,
    ).toEqual(['red', 'blue']);
    expect(resolveNetworkGraphColors(element, { series: [] })).toEqual(colors);
    expect(() => resolveNetworkGraphColors(element, { series: ['var(--absent)'] })).toThrow();
  });
  it('handles a missing regex capture', () => {
    const colors = setup();
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      return String(this) === 'var(--custom)'
        ? ['var(--custom)']
        : (Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null);
    });
    try {
      expect(
        resolveNetworkGraphColors(element, { ...colors, series: ['var(--custom)'] }).series,
      ).toEqual(['var(--custom)']);
    } finally {
      spy.mockRestore();
    }
  });
  it('resolves nodes, links and background', () => {
    const colors = setup();
    const result = createNetworkGraphDefinition({
      element,
      data,
      colors,
      options: { chartBackground: 'red' },
    });
    expect(result).toMatchObject({
      type: 'network',
      chartBackground: 'red',
      series: [
        {
          nodes: [
            { name: 'A', color: '#123456' },
            { id: '2', name: 'B', value: 4, symbolSize: 20, color: '#abc' },
          ],
          links: [
            { source: '1', target: '2' },
            { source: '2', target: '1', value: 3, color: '#def' },
          ],
        },
      ],
    });
    expect(() =>
      createNetworkGraphDefinition({ element, data, colors: { ...colors, series: [] } }),
    ).toThrow();
    expect(
      createNetworkGraphDefinition({
        element,
        data: { series: [{ label: 'Custom', nodes: [], links: [] }] },
        colors,
      }).series[0]?.label,
    ).toBe('Custom');
  });
  it('merges graph series and native options', () => {
    const generated = {
      series: [
        { type: 'graph' as const, data: [{ name: 'A', symbolSize: 10 }], links: [] },
        { type: 'line' as const },
      ],
      tooltip: { textStyle: { color: 'red' } },
      legend: { show: false },
    };
    expect(mergeNetworkGraphOptions(generated).series).toHaveLength(1);
    expect(
      mergeNetworkGraphOptions(generated, {
        series: { type: 'graph', symbolSize: 20 },
        showLegend: true,
        tooltip: { textStyle: { fontSize: 12 } },
      }),
    ).toMatchObject({
      series: [{ symbolSize: 20, data: [{ name: 'A' }] }],
      legend: { show: true },
      tooltip: { textStyle: { color: 'red', fontSize: 12 } },
    });
    expect(mergeNetworkGraphOptions({}, { tooltip: [], legend: [], series: [] })).toMatchObject({
      tooltip: [],
      legend: [],
      series: [],
    });
    expect(
      mergeNetworkGraphOptions(
        { series: [{ type: 'graph' }] },
        { series: [{ type: 'graph', data: [], links: [] }] },
      ).series,
    ).toMatchObject([{ data: [], links: [] }]);
  });
});

it('preserves primitive nodes and removes generated sizes for a custom series size', () => {
  const result = mergeNetworkGraphOptions(
    { series: [{ type: 'graph', data: [1, { name: 'A', symbolSize: 10 }] }] },
    { series: { type: 'graph', symbolSize: 30 } },
  );
  expect(result.series).toMatchObject([{ data: [1, { name: 'A' }], links: [] }]);
  expect(result.series).toEqual([expect.objectContaining({ data: [1, { name: 'A' }] })]);
});

it('falls back to empty data and links when neither series supplies them', () => {
  expect(
    mergeNetworkGraphOptions(
      { series: [{ type: 'graph' }] },
      { series: { type: 'graph', symbolSize: 30 } },
    ).series,
  ).toMatchObject([{ data: [], links: [] }]);
  expect(
    mergeNetworkGraphOptions(
      { series: [{ type: 'graph', data: [{ name: 'A' }], links: [{ source: 'A', target: 'B' }] }] },
      { series: { type: 'graph' } },
    ).series,
  ).toMatchObject([{ data: [{ name: 'A' }], links: [{ source: 'A', target: 'B' }] }]);
});
