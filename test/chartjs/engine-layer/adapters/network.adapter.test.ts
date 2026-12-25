import { describe, expect, it } from 'vitest';
import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSNetworkGraphProps } from '@/components/chartjs/engine-layer/adapters/network.adapter';

type Props = EngineRendererProps;
const createProps = (overrides: Partial<Props> = {}): Props => ({
  type: 'network-graph' as Props['type'],
  resolvedEngine: 'chartjs',
  data: { labels: ['Jan'], series: [{ label: 'Revenue', data: [10] }] },
  ...overrides,
});

const colors = {
  series: ['red'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'silver',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};

describe('adaptChartJSNetworkGraphProps', () => {
  it('maps renderer properties and colors', () => {
    const options = { showLegend: true };
    const customStyles = {};
    const result = adaptChartJSNetworkGraphProps(
      createProps({
        colors,
        options,
        customStyles,
        effect: 'bounce',
        showDownload: false,
        downloadPlacement: 'top-right',
        className: 'custom',
        testId: 'chart',
      }),
    );
    expect(result).toMatchObject({
      effect: 'bounce',
      options,
      rendererCustomStyles: customStyles,
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'custom',
      testId: 'chart',
      colors: { series: ['red'], tooltipText: 'black' },
    });
    expect(result.colors?.series).not.toBe(colors.series);
    expect(
      adaptChartJSNetworkGraphProps(createProps({ colors: { axisText: 'red' } })).colors,
    ).not.toHaveProperty('series');
  });

  it.each([
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('preserves effect %s', (effect) => {
    expect(adaptChartJSNetworkGraphProps(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported optional properties', () => {
    const result = adaptChartJSNetworkGraphProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.effect).toBe(undefined);
    expect(result).not.toHaveProperty('colors');
    expect(result).not.toHaveProperty('options');
    expect(result).not.toHaveProperty('rendererCustomStyles');
    expect(
      adaptChartJSNetworkGraphProps(
        createProps({ effect: 'invalid' as NonNullable<Props['effect']> }),
      ).effect,
    ).toBe(undefined);
  });
  it('maps nodes and edges and defaults missing graph data', () => {
    const nodes = [{ id: 'a', label: 'A', size: 10, color: 'red' }, { id: 'b' }];
    const edges = [{ from: 'a', to: 'b', color: 'blue' }];
    const data = {
      labels: [],
      series: [{ label: 'Graph', data: [] }],
      nodes,
      edges,
    } as unknown as Props['data'];
    expect(adaptChartJSNetworkGraphProps(createProps({ data })).data).toEqual({
      label: 'Graph',
      nodes,
      edges,
    });
    expect(
      adaptChartJSNetworkGraphProps(createProps({ data: { labels: [], series: [] } })).data,
    ).toEqual({ label: 'Network', nodes: [], edges: [] });
  });
});
