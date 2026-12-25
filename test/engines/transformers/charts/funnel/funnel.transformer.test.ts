import { describe, expect, it } from 'vitest';

import { transformFunnelChartData } from '@/engines/transformers/charts/funnel/funnel.transformer';

describe('transformFunnelChartData', () => {
  it('transforms records using default keys', () => {
    const result = transformFunnelChartData(
      [
        { label: 'Visitors', value: 100 },
        { label: 'Leads', value: 60 },
        { label: 'Customers', value: 20 },
      ],
      { label: 'Conversion' },
    );

    expect(result).toEqual({
      labels: ['Visitors', 'Leads', 'Customers'],
      series: [
        {
          label: 'Conversion',
          data: [100, 60, 20],
        },
      ],
    });
  });

  it('transforms JSON strings using custom keys', () => {
    const result = transformFunnelChartData(
      JSON.stringify([
        { stage: 'Visitors', count: '100' },
        { stage: 'Leads', count: 60 },
      ]),
      {
        label: 'Sales',
        labelKey: 'stage',
        valueKey: 'count',
      },
    );

    expect(result).toEqual({
      labels: ['Visitors', 'Leads'],
      series: [
        {
          label: 'Sales',
          data: [100, 60],
        },
      ],
    });
  });

  it('preserves stage order, duplicate labels and signed values', () => {
    const result = transformFunnelChartData(
      [
        { label: 'B', value: 20 },
        { label: 'A', value: -10 },
        { label: 'B', value: 100 },
        { label: 'C', value: 0 },
      ],
      { label: 'Conversion' },
    );

    expect(result.labels).toEqual(['B', 'A', 'B', 'C']);
    expect(result.series[0]?.data).toEqual([20, -10, 100, 0]);
  });

  it('uses the default value for invalid numeric values', () => {
    const result = transformFunnelChartData(
      [
        { label: 'A', value: 'invalid' },
        { label: 'B', value: NaN },
        { label: 'C', value: Infinity },
        { label: 'D', value: null },
        { label: 'E' },
        { label: 'F', value: '' },
      ],
      { label: 'Conversion' },
    );

    expect(result.series[0]?.data).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('uses a custom default value', () => {
    const result = transformFunnelChartData(
      [{ label: 'A', value: 'invalid' }, { label: 'B', value: 25 }, { label: 'C' }],
      {
        label: 'Conversion',
        defaultValue: 10,
      },
    );

    expect(result.series[0]?.data).toEqual([10, 25, 10]);
  });

  it('handles empty input', () => {
    const result = transformFunnelChartData([], {
      label: 'Conversion',
    });

    expect(result).toEqual({
      labels: [],
      series: [
        {
          label: 'Conversion',
          data: [],
        },
      ],
    });
  });

  it.each([NaN, Infinity, -Infinity])('rejects non-finite default value %s', (defaultValue) => {
    expect(() =>
      transformFunnelChartData([], {
        label: 'Conversion',
        defaultValue,
      }),
    ).toThrow();
  });

  it('rejects invalid JSON', () => {
    expect(() =>
      transformFunnelChartData('invalid-json', {
        label: 'Conversion',
      }),
    ).toThrow();
  });

  it('rejects invalid records', () => {
    expect(() =>
      transformFunnelChartData('[null]', {
        label: 'Conversion',
      }),
    ).toThrow();
  });
});
