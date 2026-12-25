import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptEChartsTreemapProps } from '@/components/echarts/engine-layer/adapters/treemap.adapter';

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'treemap',
    resolvedEngine: 'echarts',
    data: { labels: ['A', 'B'], series: [{ label: 'Revenue', data: [10, 20] }] },
    ...overrides,
  }) as EngineRendererProps;

const createData = (labels: string[], series: unknown[]): EngineRendererProps['data'] =>
  ({ labels, series }) as EngineRendererProps['data'];

const effects = [
  'none', 'bounce', 'wobble', 'elastic', 'progressive-trace', 'elastic-glide', 'staggered-reveal',
] as const;

describe('adaptEChartsTreemapProps', () => {
  it.each(effects)('forwards the %s effect', (effect) => {
    expect(adaptEChartsTreemapProps(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported effects and colors', () => {
    expect(adaptEChartsTreemapProps(createProps()).effect).toBe(undefined);
    expect(adaptEChartsTreemapProps(createProps({ effect: 'unsupported' as EngineRendererProps['effect'] & string })).effect).toBe(undefined);
    expect(adaptEChartsTreemapProps(createProps()).colors).toBeUndefined();
  });

  it('forwards renderer properties and maps colors', () => {
    const colors = {
      series: ['red', 'blue'], axisText: 'black', axisLine: 'gray', grid: 'silver',
      tooltipBackground: 'white', tooltipText: 'black', tooltipBorder: 'gray',
    };
    const options = {};
    const customStyles = {};
    const result = adaptEChartsTreemapProps(createProps({
      colors, options, customStyles, showDownload: false,
      downloadPlacement: 'top-right', className: 'chart', testId: 'chart-test',
    }));
    expect(result).toMatchObject({
      options, rendererCustomStyles: customStyles, showDownload: false,
      downloadPlacement: 'top-right', className: 'chart', testId: 'chart-test',
      colors: colors,
    });
    expect(adaptEChartsTreemapProps(createProps({ colors: { axisText: 'black' } })).colors).toEqual({ axisText: 'black' });
  });
  it('maps numeric series, supplies missing labels and filters invalid series', () => {
    const result = adaptEChartsTreemapProps(createProps({ data: createData(['A'], [
      { label: 'Revenue', color: 'red', data: [10, 20, 0] },
      { label: 'Invalid', data: [{ x: 1, y: 2 }] },
      { label: 'Empty', data: [] },
    ]) }));
    expect(result.data).toEqual({ series: [
      { label: 'Revenue', color: 'red', data: [
        { name: 'A', value: 10 }, { name: 'Item 2', value: 20 }, { name: 'Item 3', value: 0 },
      ] }, { label: 'Empty', data: [] },
    ] });
    expect(adaptEChartsTreemapProps(createProps({ data: createData([], []) })).data).toEqual({ series: [] });
  });

  it('guards against invalid data between series filtering and mapping', () => {
    let reads = 0;
    const series = {
      label: 'Changing',
      get data() {
        reads += 1;
        return reads === 1 ? [10] : [{ x: 1, y: 2 }];
      },
    };
    expect(adaptEChartsTreemapProps(createProps({ data: createData(['A'], [series]) })).data).toEqual({
      series: [{ label: 'Changing', data: [] }],
    });
  });
});
