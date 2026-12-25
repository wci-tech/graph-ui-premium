import { describe, expect, it } from 'vitest';

import { adaptEChartsTreemapProps } from '@/components/echarts/engine-layer/adapters/treemap.adapter';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

type ChartOptions = NonNullable<EngineRendererProps['options']>;

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'treemap',
    resolvedEngine: 'echarts',
    data: {
      labels: ['Products', 'Services', 'Other'],
      series: [
        {
          label: 'Revenue',
          data: [100, 60, 20],
          color: '#3155e7',
        },
      ],
    },
    ...overrides,
  }) as EngineRendererProps;

describe('adaptEChartsTreemapProps', () => {
  it('transforms a numeric series into treemap nodes', () => {
    const result = adaptEChartsTreemapProps(createProps());

    expect(result.data).toEqual({
      series: [
        {
          label: 'Revenue',
          data: [
            {
              name: 'Products',
              value: 100,
              color: '#3155e7',
            },
            {
              name: 'Services',
              value: 60,
              color: '#3155e7',
            },
            {
              name: 'Other',
              value: 20,
              color: '#3155e7',
            },
          ],
        },
      ],
    });
  });

  it('forwards supported properties and colors', () => {
    const props = createProps({
      effect: 'elastic',
      colors: {
        series: ['red', 'blue'],
        axisText: '#111111',
        axisLine: '#222222',
        grid: '#333333',
        tooltipBackground: '#444444',
        tooltipText: '#ffffff',
        tooltipBorder: '#555555',
      },
      options: {},
      showDownload: false,
      downloadPlacement: 'bottom-right',
      customStyles: {},
      className: 'custom-treemap',
      testId: 'custom-treemap-test-id',
    });

    const result = adaptEChartsTreemapProps(props);

    expect(result).toMatchObject({
      effect: 'elastic',
      colors: props.colors,
      options: props.options,
      showDownload: false,
      downloadPlacement: 'bottom-right',
      rendererCustomStyles: props.customStyles,
      className: 'custom-treemap',
      testId: 'custom-treemap-test-id',
    });

    expect(result.colors?.series).not.toBe(props.colors?.series);
  });

  it.each([
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('supports the %s effect', (effect) => {
    const result = adaptEChartsTreemapProps(createProps({ effect }));

    expect(result.effect).toBe(effect);
  });

  it('omits unsupported effects', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        effect: 'unsupported' as ChartEffect,
      }),
    );

    expect(result.effect).toBeUndefined();
  });

  it('omits optional properties when not provided', () => {
    const result = adaptEChartsTreemapProps(createProps());

    expect(result.effect).toBeUndefined();
    expect(result.colors).toBeUndefined();
    expect(result.options).toBeUndefined();
    expect(result.showDownload).toBeUndefined();
    expect(result.downloadPlacement).toBeUndefined();
    expect(result.rendererCustomStyles).toBeUndefined();
    expect(result.className).toBeUndefined();
    expect(result.testId).toBeUndefined();
  });

  it('handles colors without a series palette', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        colors: {
          axisText: 'red',
          grid: 'blue',
        },
      }),
    );

    expect(result.colors).toEqual({
      axisText: 'red',
      grid: 'blue',
    });

    expect(result.colors?.series).toBeUndefined();
  });

  it('preserves an empty series palette', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        colors: {
          series: [],
        },
      }),
    );

    expect(result.colors?.series).toEqual([]);
  });

  it('groups multiple multi-value series into parent nodes', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: ['A', 'B'],
          series: [
            {
              label: 'Revenue',
              data: [100, 50],
              color: 'red',
            },
            {
              label: 'Expenses',
              data: [80, 40],
              color: 'blue',
            },
          ],
        },
      }),
    );

    expect(result.data).toEqual({
      series: [
        {
          label: 'Treemap',
          data: [
            {
              name: 'Revenue',
              value: 150,
              color: 'red',
              children: [
                { name: 'A', value: 100, color: 'red' },
                { name: 'B', value: 50, color: 'red' },
              ],
            },
            {
              name: 'Expenses',
              value: 120,
              color: 'blue',
              children: [
                { name: 'A', value: 80, color: 'blue' },
                { name: 'B', value: 40, color: 'blue' },
              ],
            },
          ],
        },
      ],
    });
  });

  it('keeps multiple single-value series as leaf nodes', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: [],
          series: [
            {
              label: 'Revenue',
              data: [100],
            },
            {
              label: 'Expenses',
              data: [50],
            },
          ],
        },
      }),
    );

    expect(result.data).toEqual({
      series: [
        {
          label: 'Treemap',
          data: [
            { name: 'Revenue', value: 100 },
            { name: 'Expenses', value: 50 },
          ],
        },
      ],
    });
  });

  it('groups mixed single-value and multi-value series', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: [],
          series: [
            {
              label: 'Revenue',
              data: [100],
            },
            {
              label: 'Expenses',
              data: [50, 25],
            },
          ],
        },
      }),
    );

    expect(result.data).toEqual({
      series: [
        {
          label: 'Treemap',
          data: [
            {
              name: 'Revenue',
              value: 100,
              children: [{ name: 'Revenue', value: 100 }],
            },
            {
              name: 'Expenses',
              value: 75,
              children: [
                { name: 'Expenses 1', value: 50 },
                { name: 'Expenses 2', value: 25 },
              ],
            },
          ],
        },
      ],
    });
  });

  it('preserves explicit native multi-series layouts', () => {
    const props = createProps({
      data: {
        labels: ['A', 'B'],
        series: [
          {
            label: 'Revenue',
            data: [100, 50],
            color: 'red',
          },
          {
            label: 'Expenses',
            data: [80, 40],
          },
        ],
      },
      options: {
        series: [
          { left: '0%', width: '50%' },
          { left: '50%', width: '50%' },
        ],
      } as ChartOptions,
    });

    const result = adaptEChartsTreemapProps(props);

    expect(result.data).toEqual({
      series: [
        {
          label: 'Revenue',
          color: 'red',
          data: [
            { name: 'A', value: 100, color: 'red' },
            { name: 'B', value: 50, color: 'red' },
          ],
        },
        {
          label: 'Expenses',
          data: [
            { name: 'A', value: 80 },
            { name: 'B', value: 40 },
          ],
        },
      ],
    });

    expect(result.options).toBe(props.options);
  });

  it.each([
    {
      name: 'empty native series',
      series: [],
    },
    {
      name: 'single native series',
      series: [{ type: 'treemap' }],
    },
    {
      name: 'native series object',
      series: { type: 'treemap' },
    },
  ])('uses the shared layout for $name', ({ series }) => {
    const result = adaptEChartsTreemapProps(
      createProps({
        options: {
          series,
        } as ChartOptions,
      }),
    );

    expect(result.data.series).toHaveLength(1);
    expect(result.data.series[0]?.label).toBe('Revenue');
    expect(result.data.series[0]?.data).toHaveLength(3);
  });

  it('uses indexed fallback names when labels are missing', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: ['Custom'],
          series: [
            {
              label: 'Revenue',
              data: [100, 50, 25],
            },
          ],
        },
      }),
    );

    expect(result.data.series[0]?.data).toEqual([
      { name: 'Custom', value: 100 },
      { name: 'Revenue 2', value: 50 },
      { name: 'Revenue 3', value: 25 },
    ]);
  });

  it('uses the series label for a single value without a label', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: [],
          series: [
            {
              label: 'Revenue',
              data: [100],
            },
          ],
        },
      }),
    );

    expect(result.data.series).toEqual([
      {
        label: 'Revenue',
        data: [{ name: 'Revenue', value: 100 }],
      },
    ]);
  });

  it('preserves explicitly provided empty labels', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: [''],
          series: [
            {
              label: 'Revenue',
              data: [100],
            },
          ],
        },
      }),
    );

    expect(result.data.series[0]?.data).toEqual([{ name: '', value: 100 }]);
  });

  it('uses the default Treemap label when the series label is missing', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: ['A'],
          series: [
            {
              data: [100],
            },
          ],
        } as unknown as EngineRendererProps['data'],
      }),
    );

    expect(result.data.series).toEqual([
      {
        label: 'Treemap',
        data: [{ name: 'A', value: 100 }],
      },
    ]);
  });

  it('filters negative and non-finite values while preserving zero', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: [],
          series: [
            {
              label: 'Revenue',
              data: [100, -50, NaN, Infinity, -Infinity, 0],
            },
          ],
        },
      }),
    );

    expect(result.data.series[0]?.data).toEqual([
      { name: 'Revenue 1', value: 100 },
      { name: 'Revenue 6', value: 0 },
    ]);
  });

  it('filters non-numeric series', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: ['A'],
          series: [
            {
              label: 'Invalid',
              data: [{ x: 1, y: 2 }],
            },
            {
              label: 'Valid',
              data: [100],
            },
          ],
        },
      }),
    );

    expect(result.data.series).toEqual([
      {
        label: 'Valid',
        data: [{ name: 'A', value: 100 }],
      },
    ]);
  });

  it('filters empty series and series without valid values', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: [],
          series: [
            {
              label: 'Empty',
              data: [],
            },
            {
              label: 'Invalid',
              data: [-100, NaN, Infinity],
            },
            {
              label: 'Valid',
              data: [100, 50],
            },
          ],
        },
      }),
    );

    expect(result.data.series).toEqual([
      {
        label: 'Valid',
        data: [
          { name: 'Valid 1', value: 100 },
          { name: 'Valid 2', value: 50 },
        ],
      },
    ]);
  });

  it('handles empty data', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: [],
          series: [],
        },
      }),
    );

    expect(result.data).toEqual({
      series: [],
    });
  });

  it('returns empty data when all series are invalid', () => {
    const result = adaptEChartsTreemapProps(
      createProps({
        data: {
          labels: [],
          series: [
            {
              label: 'Invalid',
              data: [-10, NaN, Infinity],
            },
          ],
        },
      }),
    );

    expect(result.data).toEqual({
      series: [],
    });
  });
});
