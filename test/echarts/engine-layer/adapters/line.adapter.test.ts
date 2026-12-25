import { describe, expect, it } from 'vitest';

import { adaptEChartsLineProps as adapt } from '@/components/echarts/engine-layer/adapters/line.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

type Props = EngineRendererProps;
const asData = (data: unknown): Props['data'] => data as Props['data'];
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'line',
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

describe('adaptEChartsLineProps', () => {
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
    expect(adapt(createProps()).data).toMatchObject({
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
    });
    for (const appearance of ['solid', 'smooth', 'dashed', 'dotted', 'stepped'] as const) {
      expect(adapt(createProps({ appearance })).appearance).toBe(appearance);
    }
    expect(adapt(createProps({ appearance: 'basic' })).appearance).toBe('solid');
    expect(
      adapt(createProps({ appearance: 'invalid' as NonNullable<Props['appearance']> })).appearance,
    ).toBeUndefined();
    expect(adapt(createProps()).appearance).toBeUndefined();
  });
});
