import { describe, expect, it } from 'vitest';

import { adaptEChartsFunnelProps } from '@/components/echarts/engine-layer/adapters/funnel.adapter';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'funnel',
    resolvedEngine: 'echarts',
    data: {
      labels: ['Visitors', 'Leads', 'Customers'],
      series: [
        {
          label: 'Conversion',
          data: [100, 60, 20],
          color: '#3155e7',
        },
      ],
    },
    ...overrides,
  }) as EngineRendererProps;

describe('adaptEChartsFunnelProps', () => {
  it('transforms funnel data and copies labels and values', () => {
    const props = createProps();
    const result = adaptEChartsFunnelProps(props);

    expect(result.data).toEqual({
      labels: ['Visitors', 'Leads', 'Customers'],
      series: [
        {
          label: 'Conversion',
          data: [100, 60, 20],
          color: '#3155e7',
        },
      ],
    });

    expect(result.data.labels).not.toBe(props.data.labels);
    expect(result.data.series[0]?.data).not.toBe(props.data.series[0]?.data);
  });

  it('forwards supported properties and colors', () => {
    const props = createProps({
      effect: 'elastic',
      colors: {
        series: ['red', 'blue', 'green'],
        axisText: '#111111',
        axisLine: '#222222',
        grid: '#333333',
        tooltipBackground: '#444444',
        tooltipText: '#ffffff',
        tooltipBorder: '#555555',
      },
      options: {},
      showDownload: false,
      downloadPlacement: 'bottom-left',
      customStyles: {},
      className: 'custom-funnel',
      testId: 'custom-funnel-test-id',
    });

    const result = adaptEChartsFunnelProps(props);

    expect(result).toMatchObject({
      effect: 'elastic',
      colors: props.colors,
      options: props.options,
      showDownload: false,
      downloadPlacement: 'bottom-left',
      rendererCustomStyles: props.customStyles,
      className: 'custom-funnel',
      testId: 'custom-funnel-test-id',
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
    const result = adaptEChartsFunnelProps(createProps({ effect }));

    expect(result.effect).toBe(effect);
  });

  it('omits unsupported effects', () => {
    const result = adaptEChartsFunnelProps(
      createProps({
        effect: 'unsupported' as ChartEffect,
      }),
    );

    expect(result.effect).toBeUndefined();
  });

  it('omits optional properties when not provided', () => {
    const result = adaptEChartsFunnelProps(createProps());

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
    const result = adaptEChartsFunnelProps(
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
    const result = adaptEChartsFunnelProps(
      createProps({
        colors: {
          series: [],
        },
      }),
    );

    expect(result.colors?.series).toEqual([]);
  });

  it('transforms multiple series with and without colors', () => {
    const result = adaptEChartsFunnelProps(
      createProps({
        data: {
          labels: ['A', 'B'],
          series: [
            {
              label: 'First',
              data: [100, 50],
              color: 'red',
            },
            {
              label: 'Second',
              data: [80, 40],
            },
          ],
        },
      }),
    );

    expect(result.data).toEqual({
      labels: ['A', 'B'],
      series: [
        {
          label: 'First',
          data: [100, 50],
          color: 'red',
        },
        {
          label: 'Second',
          data: [80, 40],
        },
      ],
    });
  });

  it('preserves an explicitly provided empty color', () => {
    const result = adaptEChartsFunnelProps(
      createProps({
        data: {
          labels: ['A'],
          series: [
            {
              label: 'First',
              data: [100],
              color: '',
            },
          ],
        },
      }),
    );

    expect(result.data.series[0]?.color).toBe('');
  });

  it('handles empty data', () => {
    const result = adaptEChartsFunnelProps(
      createProps({
        data: {
          labels: [],
          series: [],
        },
      }),
    );

    expect(result.data).toEqual({
      labels: [],
      series: [],
    });
  });

  it('handles empty numeric series', () => {
    const result = adaptEChartsFunnelProps(
      createProps({
        data: {
          labels: [],
          series: [
            {
              label: 'Empty',
              data: [],
            },
          ],
        },
      }),
    );

    expect(result.data.series).toEqual([
      {
        label: 'Empty',
        data: [],
      },
    ]);
  });

  it('normalizes non-numeric series to empty arrays', () => {
    const result = adaptEChartsFunnelProps(
      createProps({
        data: {
          labels: ['A'],
          series: [
            {
              label: 'Invalid',
              data: [{ x: 1, y: 2 }],
              color: 'red',
            },
          ],
        },
      }),
    );

    expect(result.data.series).toEqual([
      {
        label: 'Invalid',
        data: [],
        color: 'red',
      },
    ]);
  });
});
