import { describe, expect, it } from 'vitest';

import { adaptChartJSTreemapProps } from '@/components/chartjs/engine-layer/adapters/treemap.adapter';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'treemap',
    resolvedEngine: 'chartjs',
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

describe('adaptChartJSTreemapProps', () => {
  it('transforms a numeric series into treemap items', () => {
    const result = adaptChartJSTreemapProps(createProps());

    expect(result.data).toEqual([
      {
        label: 'Products',
        value: 100,
        color: '#3155e7',
      },
      {
        label: 'Services',
        value: 60,
        color: '#3155e7',
      },
      {
        label: 'Other',
        value: 20,
        color: '#3155e7',
      },
    ]);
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

    const result = adaptChartJSTreemapProps(props);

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
    const result = adaptChartJSTreemapProps(createProps({ effect }));

    expect(result.effect).toBe(effect);
  });

  it('omits an unsupported effect', () => {
    const result = adaptChartJSTreemapProps(
      createProps({
        effect: 'unsupported' as ChartEffect,
      }),
    );

    expect(result.effect).toBeUndefined();
  });

  it('omits optional properties when not provided', () => {
    const result = adaptChartJSTreemapProps(createProps());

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
    const result = adaptChartJSTreemapProps(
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
    const result = adaptChartJSTreemapProps(
      createProps({
        colors: {
          series: [],
        },
      }),
    );

    expect(result.colors?.series).toEqual([]);
  });

  it('groups multiple series containing multiple values', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([
      {
        label: 'A',
        value: 100,
        color: 'red',
        group: 'Revenue',
      },
      {
        label: 'B',
        value: 50,
        color: 'red',
        group: 'Revenue',
      },
      {
        label: 'A',
        value: 80,
        color: 'blue',
        group: 'Expenses',
      },
      {
        label: 'B',
        value: 40,
        color: 'blue',
        group: 'Expenses',
      },
    ]);
  });

  it('does not group multiple single-value series', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([
      {
        label: 'Revenue',
        value: 100,
      },
      {
        label: 'Expenses',
        value: 50,
      },
    ]);
  });

  it('groups mixed single-value and multi-value series', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([
      {
        label: 'Revenue',
        value: 100,
        group: 'Revenue',
      },
      {
        label: 'Expenses 1',
        value: 50,
        group: 'Expenses',
      },
      {
        label: 'Expenses 2',
        value: 25,
        group: 'Expenses',
      },
    ]);
  });

  it('uses indexed fallback labels when labels are missing', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([
      {
        label: 'Custom',
        value: 100,
      },
      {
        label: 'Revenue 2',
        value: 50,
      },
      {
        label: 'Revenue 3',
        value: 25,
      },
    ]);
  });

  it('preserves an explicitly provided empty label', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([
      {
        label: '',
        value: 100,
      },
    ]);
  });

  it('filters negative and non-finite values while preserving zero', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([
      {
        label: 'Revenue 1',
        value: 100,
      },
      {
        label: 'Revenue 6',
        value: 0,
      },
    ]);
  });

  it('filters non-numeric series', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([
      {
        label: 'A',
        value: 100,
      },
    ]);
  });

  it('filters empty series and series without valid values', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([
      {
        label: 'Valid 1',
        value: 100,
      },
      {
        label: 'Valid 2',
        value: 50,
      },
    ]);
  });

  it('handles empty data', () => {
    const result = adaptChartJSTreemapProps(
      createProps({
        data: {
          labels: [],
          series: [],
        },
      }),
    );

    expect(result.data).toEqual([]);
  });

  it('returns empty data when all series are invalid', () => {
    const result = adaptChartJSTreemapProps(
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

    expect(result.data).toEqual([]);
  });
});
