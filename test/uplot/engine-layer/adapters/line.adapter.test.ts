import { describe, expect, it } from 'vitest';

import { adaptUPlotLineProps } from '@/components/uplot/engineLayer/adapters/line.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

type ChartOptions = NonNullable<EngineRendererProps['options']>;
type ChartAppearance = NonNullable<EngineRendererProps['appearance']>;
type ChartEffect = NonNullable<EngineRendererProps['effect']>;
type AdapterResult = ReturnType<typeof adaptUPlotLineProps>;

const getLineChartData = (result: AdapterResult) => {
  const { data } = result;

  if (!data || Array.isArray(data)) {
    throw new Error('Expected LineChartData from the uPlot line adapter');
  }

  return data;
};

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'line',
    resolvedEngine: 'uplot',
    data: {
      labels: ['January', 'February', 'March'],
      series: [
        {
          label: 'Revenue',
          data: [100, 200, 300],
          color: '#3155e7',
        },
      ],
    },
    ...overrides,
  }) as EngineRendererProps;

describe('adaptUPlotLineProps', () => {
  it('forwards all supported properties', () => {
    const props = createProps({
      appearance: 'smooth',
      effect: 'fade-in' as ChartEffect,
      options: {
        height: 400,
        fileName: 'revenue-chart',
        chartBackground: '#ffffff',
      },
      showDownload: true,
      downloadPlacement: 'bottom-right',
      customStyles: {},
      className: 'custom-line-chart',
      testId: 'custom-line-chart-test-id',
    });

    const result = adaptUPlotLineProps(props);

    expect(result).toMatchObject({
      appearance: 'smooth',
      effect: 'fade-in',
      options: {
        height: 400,
        fileName: 'revenue-chart',
        chartBackground: '#ffffff',
      },
      showDownload: true,
      downloadPlacement: 'bottom-right',
      rendererCustomStyles: props.customStyles,
      className: 'custom-line-chart',
      testId: 'custom-line-chart-test-id',
    });
  });

  it('omits optional properties when not provided', () => {
    const result = adaptUPlotLineProps(createProps());

    expect(result.effect).toBe('none');
    expect(result.options).toBeUndefined();
    expect(result.appearance).toBeUndefined();
    expect(result.showDownload).toBeUndefined();
    expect(result.downloadPlacement).toBeUndefined();
    expect(result.rendererCustomStyles).toBeUndefined();
    expect(result.className).toBeUndefined();
    expect(result.testId).toBeUndefined();
  });

  it.each(['none', 'fade-in'] as const)('supports the %s effect', (effect) => {
    const result = adaptUPlotLineProps(createProps({ effect: effect as ChartEffect }));

    expect(result.effect).toBe(effect);
  });

  it.each([
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
    'unsupported',
  ])('falls back to none for the %s effect', (effect) => {
    const result = adaptUPlotLineProps(createProps({ effect: effect as ChartEffect }));

    expect(result.effect).toBe('none');
  });

  it.each([
    { appearance: 'basic', expected: 'solid' },
    { appearance: 'solid', expected: 'solid' },
    { appearance: 'smooth', expected: 'smooth' },
    { appearance: 'stepped', expected: 'stepped' },
  ])('resolves $appearance appearance to $expected', ({ appearance, expected }) => {
    const result = adaptUPlotLineProps(
      createProps({
        appearance: appearance as ChartAppearance,
      }),
    );

    expect(result.appearance).toBe(expected);
  });

  it('omits unsupported appearances', () => {
    const result = adaptUPlotLineProps(
      createProps({
        appearance: 'unsupported' as ChartAppearance,
      }),
    );

    expect(result.appearance).toBeUndefined();
  });

  it('preserves an explicitly disabled download', () => {
    const result = adaptUPlotLineProps(createProps({ showDownload: false }));

    expect(result.showDownload).toBe(false);
  });

  it('preserves empty options', () => {
    const result = adaptUPlotLineProps(createProps({ options: {} }));

    expect(result.options).toEqual({});
  });

  it('filters unsupported options and invalid option types', () => {
    const result = adaptUPlotLineProps(
      createProps({
        options: {
          height: '400px',
          fileName: 123,
          chartBackground: false,
          animation: true,
          crosshair: true,
        } as unknown as ChartOptions,
      }),
    );

    expect(result.options).toEqual({});
  });

  it('preserves supported options while removing unsupported options', () => {
    const result = adaptUPlotLineProps(
      createProps({
        options: {
          height: 350,
          fileName: 'line-chart',
          chartBackground: 'transparent',
          animation: false,
          crosshair: true,
        } as ChartOptions,
      }),
    );

    expect(result.options).toEqual({
      height: 350,
      fileName: 'line-chart',
      chartBackground: 'transparent',
    });
  });

  it('preserves zero height and empty string options', () => {
    const result = adaptUPlotLineProps(
      createProps({
        options: {
          height: 0,
          fileName: '',
          chartBackground: '',
        },
      }),
    );

    expect(result.options).toEqual({
      height: 0,
      fileName: '',
      chartBackground: '',
    });
  });

  it('transforms multiple series with optional colors', () => {
    const result = adaptUPlotLineProps(
      createProps({
        data: {
          labels: ['A', 'B'],
          series: [
            {
              label: 'Revenue',
              data: [100, 200],
              color: 'red',
            },
            {
              label: 'Expenses',
              data: [50, 80],
            },
            {
              label: 'Profit',
              data: [50, 120],
              color: '',
            },
          ],
        },
      }),
    );

    const data = getLineChartData(result);

    expect(data.series).toEqual([
      {
        label: 'Revenue',
        data: [100, 200],
        color: 'red',
      },
      {
        label: 'Expenses',
        data: [50, 80],
      },
      {
        label: 'Profit',
        data: [50, 120],
      },
    ]);
  });

  it.each([
    { value: null },
    { value: undefined },
    { value: 100 },
    { value: 'invalid' },
    { value: {} },
  ])('handles non-array series data: $value', ({ value }) => {
    const result = adaptUPlotLineProps(
      createProps({
        data: {
          labels: ['A'],
          series: [
            {
              label: 'Revenue',
              data: value,
            },
          ],
        } as unknown as EngineRendererProps['data'],
      }),
    );

    const data = getLineChartData(result);

    expect(data.series).toEqual([
      {
        label: 'Revenue',
        data: [],
      },
    ]);
  });

  it('handles empty series data', () => {
    const result = adaptUPlotLineProps(
      createProps({
        data: {
          labels: [],
          series: [
            {
              label: 'Revenue',
              data: [],
            },
          ],
        },
      }),
    );

    const data = getLineChartData(result);

    expect(data).toEqual({
      labels: [],
      series: [
        {
          label: 'Revenue',
          data: [],
        },
      ],
    });
  });

  it('handles empty chart data', () => {
    const result = adaptUPlotLineProps(
      createProps({
        data: {
          labels: [],
          series: [],
        },
      }),
    );

    const data = getLineChartData(result);

    expect(data).toEqual({
      labels: [],
      series: [],
    });
  });

  it('omits empty className and testId', () => {
    const result = adaptUPlotLineProps(
      createProps({
        className: '',
        testId: '',
      }),
    );

    expect(result.className).toBeUndefined();
    expect(result.testId).toBeUndefined();
  });
});
