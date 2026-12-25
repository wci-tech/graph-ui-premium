import { describe, expect, it } from 'vitest';

import { adaptChartJSFunnelProps } from '@/components/chartjs/engine-layer/adapters/funnel.adapter';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'funnel',
    resolvedEngine: 'chartjs',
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

describe('adaptChartJSFunnelProps', () => {
  it('transforms funnel data using the first series', () => {
    const props = createProps();
    const result = adaptChartJSFunnelProps(props);

    expect(result.labels).toEqual(['Visitors', 'Leads', 'Customers']);
    expect(result.data).toEqual([100, 60, 20]);
    expect(result.label).toBe('Conversion');
    expect(result.color).toBe('#3155e7');

    expect(result.labels).not.toBe(props.data.labels);
    expect(result.data).not.toBe(props.data.series[0]?.data);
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

    const result = adaptChartJSFunnelProps(props);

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
    const result = adaptChartJSFunnelProps(createProps({ effect }));

    expect(result.effect).toBe(effect);
  });

  it('omits an unsupported effect', () => {
    const result = adaptChartJSFunnelProps(
      createProps({
        effect: 'unsupported' as ChartEffect,
      }),
    );

    expect(result.effect).toBeUndefined();
  });

  it('omits optional properties when not provided', () => {
    const result = adaptChartJSFunnelProps(createProps());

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
    const result = adaptChartJSFunnelProps(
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

  it('handles an empty series palette', () => {
    const result = adaptChartJSFunnelProps(
      createProps({
        colors: {
          series: [],
        },
      }),
    );

    expect(result.colors?.series).toEqual([]);
  });

  it('handles empty data', () => {
    const result = adaptChartJSFunnelProps(
      createProps({
        data: {
          labels: [],
          series: [],
        },
      }),
    );

    expect(result.labels).toEqual([]);
    expect(result.data).toEqual([]);
    expect(result.label).toBeUndefined();
    expect(result.color).toBeUndefined();
  });

  it('uses only the first series when multiple series exist', () => {
    const result = adaptChartJSFunnelProps(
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
              color: 'blue',
            },
          ],
        },
      }),
    );

    expect(result.data).toEqual([100, 50]);
    expect(result.label).toBe('First');
    expect(result.color).toBe('red');
  });

  it('handles an empty numeric series without a color', () => {
    const result = adaptChartJSFunnelProps(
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

    expect(result.data).toEqual([]);
    expect(result.label).toBe('Empty');
    expect(result.color).toBeUndefined();
  });

  it('handles non-numeric series data', () => {
    const result = adaptChartJSFunnelProps(
      createProps({
        data: {
          labels: ['A'],
          series: [
            {
              label: 'Invalid',
              data: [{ x: 1, y: 2 }],
            },
          ],
        },
      }),
    );

    expect(result.data).toEqual([]);
    expect(result.label).toBe('Invalid');
  });
});
