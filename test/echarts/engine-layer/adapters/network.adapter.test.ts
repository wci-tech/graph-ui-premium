import { describe, expect, it } from 'vitest';

import { adaptEChartsNetworkGraphProps as adapt } from '@/components/echarts/engine-layer/adapters/network.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

type Props = EngineRendererProps;
const asData = (data: unknown): Props['data'] => data as Props['data'];
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'network',
    resolvedEngine: 'echarts',
    data: asData({
      labels: ['A'],
      series: [
        {
          label: 'A',
          data: [10],
          color: 'red',
          pointColor: 'blue',
          pointRadius: 3,
          borderWidth: 2,
        },
      ],
    }),
    ...overrides,
  }) as Props;
const colors = {
  series: ['red', 'blue'],
  axisText: 'gray',
  axisLine: 'black',
  grid: 'silver',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};

describe('adaptEChartsNetworkGraphProps', () => {
  it.each([
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('maps effect %s', (effect) => {
    expect(adapt(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported effects and colors', () => {
    expect(adapt(createProps()).effect).toBe(undefined);
    expect(adapt(createProps({ effect: 'invalid' as NonNullable<Props['effect']> })).effect).toBe(
      undefined,
    );
    expect(adapt(createProps()).colors).toBeUndefined();
    expect(adapt(createProps({ colors: { axisText: 'gray' } })).colors?.series).toBeUndefined();
  });

  it('forwards renderer properties and copies the palette', () => {
    const options = {};
    const customStyles = {};
    const result = adapt(
      createProps({
        colors,
        options,
        customStyles,
        showDownload: false,
        downloadPlacement: 'top-right',
        className: 'chart',
        testId: 'chart-test',
      }),
    );
    expect(result).toMatchObject({
      options,
      rendererCustomStyles: customStyles,
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'chart',
      testId: 'chart-test',
    });
    expect(result.colors?.series).toEqual(colors.series);
    expect(result.colors?.series).not.toBe(colors.series);
  });

  it('maps chart-specific data and options', () => {
    const data = {
      labels: [],
      series: [{ label: 'Graph', data: [] }],
      nodes: [
        { id: 'a', label: 'A', size: 10, color: 'red' },
        { id: 'b', label: 'B' },
      ],
      edges: [
        { from: 'a', to: 'b', color: 'blue' },
        { from: 'missing', to: 'b' },
        { from: 'a', to: 'missing' },
      ],
    };
    expect(adapt(createProps({ data: asData(data) })).data).toEqual({
      series: [
        {
          label: 'Graph',
          nodes: [
            { id: 'a', name: 'A', symbolSize: 10, color: 'red' },
            { id: 'b', name: 'B' },
          ],
          links: [{ source: 'a', target: 'b', color: 'blue' }],
        },
      ],
    });
    expect(adapt(createProps({ data: asData({ labels: [], series: [] }) })).data).toEqual({
      series: [{ label: 'Network', nodes: [], links: [] }],
    });
  });
});
