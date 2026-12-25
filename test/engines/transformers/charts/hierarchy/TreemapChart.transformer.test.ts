import { describe, expect, it } from 'vitest';

import { transformTreemapChartData } from '@/engines/transformers/charts/hierarchy/TreemapChart.transformer';

describe('transformTreemapChartData', () => {
  it('transforms individual numeric values using default keys', () => {
    const result = transformTreemapChartData(
      [
        { label: 'Products', value: 100, color: 'red' },
        { label: 'Services', value: 60, color: 'blue' },
        { label: 'Other', value: 20 },
      ],
      {},
    );

    expect(result).toEqual({
      labels: [],
      series: [
        {
          label: 'Products',
          data: [100],
          color: 'red',
        },
        {
          label: 'Services',
          data: [60],
          color: 'blue',
        },
        {
          label: 'Other',
          data: [20],
        },
      ],
    });
  });

  it('transforms grouped numeric values', () => {
    const labels = ['January', 'February', 'March'];

    const result = transformTreemapChartData(
      [
        {
          label: 'Revenue',
          value: [100, 80, 60],
          color: 'red',
        },
        {
          label: 'Expenses',
          value: [50, 40, 30],
          color: 'blue',
        },
      ],
      { labels },
    );

    expect(result).toEqual({
      labels: ['January', 'February', 'March'],
      series: [
        {
          label: 'Revenue',
          data: [100, 80, 60],
          color: 'red',
        },
        {
          label: 'Expenses',
          data: [50, 40, 30],
          color: 'blue',
        },
      ],
    });

    expect(result.labels).not.toBe(labels);
  });

  it('transforms JSON strings using custom keys', () => {
    const result = transformTreemapChartData(
      JSON.stringify([
        {
          category: 'Products',
          amount: ['100', 50],
          shade: '#3155e7',
        },
        {
          category: 'Services',
          amount: 80,
        },
      ]),
      {
        labelKey: 'category',
        valueKey: 'amount',
        colorKey: 'shade',
        labels: ['A', 'B'],
      },
    );

    expect(result).toEqual({
      labels: ['A', 'B'],
      series: [
        {
          label: 'Products',
          data: [100, 50],
          color: '#3155e7',
        },
        {
          label: 'Services',
          data: [80],
        },
      ],
    });
  });

  it('replaces invalid and negative values with the default value', () => {
    const result = transformTreemapChartData(
      [
        {
          label: 'Revenue',
          value: [100, -20, 0, '50', '-10', NaN, Infinity, -Infinity, null, '', 'invalid'],
        },
        {
          label: 'Missing',
        },
      ],
      {},
    );

    expect(result.series).toEqual([
      {
        label: 'Revenue',
        data: [100, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0],
      },
      {
        label: 'Missing',
        data: [0],
      },
    ]);
  });

  it('uses a custom non-negative default value', () => {
    const result = transformTreemapChartData(
      [
        {
          label: 'Revenue',
          value: [100, -20, 'invalid', null, 0],
        },
        {
          label: 'Expenses',
          value: -50,
        },
      ],
      { defaultValue: 10 },
    );

    expect(result.series).toEqual([
      {
        label: 'Revenue',
        data: [100, 10, 10, 10, 0],
      },
      {
        label: 'Expenses',
        data: [10],
      },
    ]);
  });

  it('preserves valid colors and omits invalid colors', () => {
    const result = transformTreemapChartData(
      [
        { label: 'A', value: 10, color: 'red' },
        { label: 'B', value: 20, color: '' },
        { label: 'C', value: 30, color: 123 },
        { label: 'D', value: 40, color: null },
        { label: 'E', value: 50 },
      ],
      {},
    );

    expect(result.series).toEqual([
      { label: 'A', data: [10], color: 'red' },
      { label: 'B', data: [20] },
      { label: 'C', data: [30] },
      { label: 'D', data: [40] },
      { label: 'E', data: [50] },
    ]);
  });

  it('preserves series order and duplicate labels', () => {
    const result = transformTreemapChartData(
      [
        { label: 'B', value: 20 },
        { label: 'A', value: 100 },
        { label: 'B', value: 50 },
      ],
      {},
    );

    expect(result.series).toEqual([
      { label: 'B', data: [20] },
      { label: 'A', data: [100] },
      { label: 'B', data: [50] },
    ]);
  });

  it('handles empty grouped values', () => {
    const result = transformTreemapChartData([{ label: 'Empty', value: [] }], {});

    expect(result).toEqual({
      labels: [],
      series: [
        {
          label: 'Empty',
          data: [],
        },
      ],
    });
  });

  it('handles empty input while preserving configured labels', () => {
    const result = transformTreemapChartData([], {
      labels: ['A', 'B'],
    });

    expect(result).toEqual({
      labels: ['A', 'B'],
      series: [],
    });
  });

  it('rejects negative default values', () => {
    expect(() =>
      transformTreemapChartData([], {
        defaultValue: -10,
      }),
    ).toThrow('[TreemapChart] Default value must be non-negative.');
  });

  it.each([NaN, Infinity, -Infinity])('rejects non-finite default value %s', (defaultValue) => {
    expect(() => transformTreemapChartData([], { defaultValue })).toThrow();
  });

  it('rejects invalid JSON', () => {
    expect(() => transformTreemapChartData('invalid-json', {})).toThrow();
  });

  it('rejects invalid records', () => {
    expect(() => transformTreemapChartData('[null]', {})).toThrow();
  });
});
