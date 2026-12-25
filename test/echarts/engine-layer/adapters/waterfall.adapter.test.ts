import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptEChartsWaterfallProps } from '@/components/echarts/engine-layer/adapters/waterfall.adapter';

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'waterfall',
    resolvedEngine: 'echarts',
    data: { labels: ['A', 'B'], series: [{ label: 'Revenue', data: [10, 20] }] },
    ...overrides,
  }) as EngineRendererProps;

const createData = (labels: string[], series: unknown[]): EngineRendererProps['data'] =>
  ({ labels, series }) as EngineRendererProps['data'];

const effects = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const;

describe('adaptEChartsWaterfallProps', () => {
  it.each(effects)('forwards the %s effect', (effect) => {
    expect(adaptEChartsWaterfallProps(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported effects and colors', () => {
    expect(adaptEChartsWaterfallProps(createProps()).effect).toBe(undefined);
    expect(
      adaptEChartsWaterfallProps(
        createProps({ effect: 'unsupported' as EngineRendererProps['effect'] & string }),
      ).effect,
    ).toBe(undefined);
    expect(adaptEChartsWaterfallProps(createProps()).colors).toBeUndefined();
  });

  it('forwards renderer properties and maps colors', () => {
    const colors = {
      series: ['red', 'blue'],
      axisText: 'black',
      axisLine: 'gray',
      grid: 'silver',
      tooltipBackground: 'white',
      tooltipText: 'black',
      tooltipBorder: 'gray',
    };
    const options = {};
    const customStyles = {};
    const result = adaptEChartsWaterfallProps(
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
      colors: colors,
    });
    expect(
      adaptEChartsWaterfallProps(createProps({ colors: { axisText: 'black' } })).colors,
    ).toEqual({ axisText: 'black' });
  });
  it('uses only the first numeric series and copies labels', () => {
    const labels = ['Opening', 'Change', 'Total'];
    const values = [100, -20, 80];
    const result = adaptEChartsWaterfallProps(
      createProps({
        data: createData(labels, [
          { label: 'Balance', data: values },
          { label: 'Ignored', data: [999] },
        ]),
      }),
    );
    expect(result.data).toEqual({ labels, data: values });
    expect(result.data?.labels).not.toBe(labels);
    expect(result.data?.data).not.toBe(values);
  });

  it('handles missing and invalid numeric series', () => {
    expect(adaptEChartsWaterfallProps(createProps({ data: createData(['A'], []) })).data).toEqual({
      labels: ['A'],
      data: [],
    });
    expect(
      adaptEChartsWaterfallProps(
        createProps({ data: createData(['A'], [{ label: 'Invalid', data: [{ x: 1, y: 2 }] }]) }),
      ).data,
    ).toEqual({ labels: ['A'], data: [] });
  });
});
