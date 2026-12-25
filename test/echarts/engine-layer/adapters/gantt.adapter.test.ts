import { describe, expect, it } from 'vitest';

import { adaptEChartsGanttProps as adapt } from '@/components/echarts/engine-layer/adapters/gantt.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

type Props = EngineRendererProps;
const asData = (data: unknown): Props['data'] => data as Props['data'];
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'gantt',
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

describe('adaptEChartsGanttProps', () => {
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
    const data = {
      labels: [],
      series: [
        {
          label: 'Tasks',
          color: 'blue',
          data: [
            { label: 'A', start: 1, end: 2, color: 'red' },
            { label: 'B', start: 2, end: 3 },
          ],
        },
      ],
    };
    expect(adapt(createProps({ data: asData(data) })).data).toEqual([
      { label: 'A', start: 1, end: 2, color: 'red' },
      { label: 'B', start: 2, end: 3, color: 'blue' },
    ]);
  });
});
