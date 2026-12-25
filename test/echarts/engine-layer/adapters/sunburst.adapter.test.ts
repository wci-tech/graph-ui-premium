import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptEChartsSunburstProps } from '@/components/echarts/engine-layer/adapters/sunburst.adapter';

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'sunburst',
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

describe('adaptEChartsSunburstProps', () => {
  it.each(effects)('forwards the %s effect', (effect) => {
    expect(adaptEChartsSunburstProps(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported effects and colors', () => {
    expect(adaptEChartsSunburstProps(createProps()).effect).toBe('none');
    expect(
      adaptEChartsSunburstProps(
        createProps({ effect: 'unsupported' as EngineRendererProps['effect'] & string }),
      ).effect,
    ).toBe('none');
    expect(adaptEChartsSunburstProps(createProps()).colors).toBeUndefined();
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
    const result = adaptEChartsSunburstProps(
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
      colors: {
        series: colors.series,
        label: 'black',
        border: 'gray',
        tooltipBackground: 'white',
        tooltipText: 'black',
        tooltipBorder: 'gray',
      },
    });
    expect(
      adaptEChartsSunburstProps(createProps({ colors: { axisText: 'black' } })).colors,
    ).toEqual({ label: 'black' });
  });
  it('preserves valid hierarchical nodes and filters invalid nodes recursively', () => {
    const leaf = { name: 'Leaf', value: 5, itemStyle: { color: 'red' } };
    const parent = { name: 'Parent', children: [leaf, { name: 'Empty', children: [] }] };
    const valid = [leaf, parent, { name: 'Zero', value: 0 }, { name: 'Negative', value: -1 }];
    const invalid = [
      null,
      [],
      1,
      'text',
      {},
      { name: 1 },
      { name: 'Bad', value: '5' },
      { name: 'Bad', value: NaN },
      { name: 'Bad', value: Infinity },
      { name: 'Bad', children: {} },
      { name: 'Bad', children: [{ name: 1 }] },
    ];
    const result = adaptEChartsSunburstProps(
      createProps({
        data: createData(
          [],
          [
            { label: 'Tree', color: 'red', data: [...valid, ...invalid] },
            { label: 'Empty', data: [] },
          ],
        ),
      }),
    );
    expect(result.data).toEqual({
      series: [
        { label: 'Tree', color: 'red', data: valid },
        { label: 'Empty', data: [] },
      ],
    });
    expect(adaptEChartsSunburstProps(createProps({ data: createData([], []) })).data).toEqual({
      series: [],
    });
  });
});
