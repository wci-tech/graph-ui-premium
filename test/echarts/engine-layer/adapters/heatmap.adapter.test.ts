import { describe, expect, it } from 'vitest';

import { adaptEChartsHeatmapProps as adapt } from '@/components/echarts/engine-layer/adapters/heatmap.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

type Props = EngineRendererProps;
const asData = (data: unknown): Props['data'] => data as Props['data'];
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'heatmap',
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

describe('adaptEChartsHeatmapProps', () => {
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
    expect(adapt(createProps()).effect).toBe('none');
    expect(adapt(createProps({ effect: 'invalid' as NonNullable<Props['effect']> })).effect).toBe(
      'none',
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
    const series = [
      {
        label: 'A',
        color: 'blue',
        data: [
          { x: 'A', y: 'Y', v: 1 },
          { x: 'A', y: 'Z', v: 2, color: 'red' },
          { x: 'B', y: 'W', v: 3 },
          { x: 'A', y: 'Q', v: NaN },
        ],
      },
    ];
    expect(adapt(createProps({ data: asData({ labels: ['A', 'A'], series }) })).data).toEqual({
      xLabels: ['A'],
      yLabels: ['Y', 'Z'],
      series: [
        { label: 'A', color: 'blue', data: [[0, 0, 1], { value: [0, 1, 2], color: 'red' }] },
      ],
    });
    expect(adapt(createProps({ data: asData({ labels: [], series }) })).data).toMatchObject({
      xLabels: ['A', 'B'],
      yLabels: ['Y', 'Z', 'W'],
    });
  });
});
