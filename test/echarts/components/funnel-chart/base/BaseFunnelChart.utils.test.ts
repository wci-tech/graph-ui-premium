import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveFunnelChartColors,
  createFunnelChartDefinition,
  mergeFunnelChartOptions,
} from '@/components/echarts/components/funnel-chart/base/BaseFunnelChart.utils';

const root = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)]) {
    element.style.setProperty(key, '#123456');
  }
  element.style.setProperty('--custom', '#abcdef');
  element.style.setProperty('--nested', 'var(--custom)');
  return element;
};
const overrides = {
  series: ['var(--custom)', 'var(--missing, #ffffff)'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};
const colors = resolveFunnelChartColors(root(), overrides);

describe('resolveFunnelChartColors', () => {
  it('reads defaults and handles empty and missing palettes', () => {
    const expected = {
      series: CHART_COLOR_VARIABLES.map(() => '#123456'),
      axisText: '#123456',
      axisLine: '#123456',
      grid: '#123456',
      tooltipBackground: '#123456',
      tooltipText: '#123456',
      tooltipBorder: '#123456',
    };
    expect(resolveFunnelChartColors(root())).toEqual(expected);
    expect(resolveFunnelChartColors(root(), {})).toEqual(expected);
    expect(resolveFunnelChartColors(root(), { series: [] })).toEqual(expected);
  });
  it('resolves custom tokens and fallback colors', () => {
    expect(colors).toEqual({ ...overrides, series: ['#abcdef', '#ffffff'] });
    expect(resolveFunnelChartColors(root(), { series: ['  #123456  '] }).series).toEqual([
      '#123456',
    ]);
    expect(resolveFunnelChartColors(root(), { series: ['var(--nested)'] }).series).toEqual([
      '#abcdef',
    ]);
  });
  it('rejects missing variables', () => {
    expect(() => resolveFunnelChartColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
    expect(() => resolveFunnelChartColors(root(), { series: ['var(--missing)'] })).toThrow();
  });
  it('returns the color if the regular expression has no variable capture', () => {
    const color = 'var(--custom)';
    const element = root();
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) return [color];
      return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
    });
    try {
      expect(resolveFunnelChartColors(element, { series: [color] }).series).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('createFunnelChartDefinition', () => {
  const data = {
    labels: ['A', 'B', 'C'],
    series: [
      { label: 'Sales', data: [10, 20, 30], colors: ['var(--custom)'] },
      { label: 'Other', data: [1] },
    ],
  };
  it('copies data and resolves series colors', () => {
    const result = createFunnelChartDefinition({ element: root(), data, colors });
    expect(result).toMatchObject({
      type: 'funnel',
      labels: data.labels,
      funnelAlign: 'center',
      sort: 'descending',
      gap: 4,
      minSize: '0%',
      maxSize: '100%',
      showLegend: true,
      boldLabels: false,
      boldLegends: false,
      series: [{ colors: ['#abcdef', '#ffffff', '#abcdef'] }, { colors: ['#abcdef'] }],
    });
    expect(result.labels).not.toBe(data.labels);
    expect(result.series[0]?.data).not.toBe(data.series[0]?.data);
  });
  it('preserves explicit options', () => {
    const options = {
      funnelAlign: 'left',
      sort: 'ascending',
      gap: 0,
      minSize: '10%',
      maxSize: '80%',
      showLegend: false,
      boldLabels: true,
      boldLegends: true,
    } as const;
    expect(createFunnelChartDefinition({ element: root(), data, colors, options })).toMatchObject(
      options,
    );
  });
  it('rejects missing series colors', () => {
    expect(() =>
      createFunnelChartDefinition({ element: root(), data, colors: { ...colors, series: [] } }),
    ).toThrow(/series color/);
  });
});
describe('mergeFunnelChartOptions', () => {
  it('preserves the defaults if options are omitted', () => {
    const generated = {};
    expect(mergeFunnelChartOptions(generated)).toBe(generated);
    expect(mergeFunnelChartOptions({}, {})).toEqual({ tooltip: {}, legend: {}, series: [] });
  });
  it('merges nested series, custom data, tooltip and legend', () => {
    const generated = {
      series: [
        {
          type: 'funnel',
          data: [{ value: 1 }],
          label: { show: true },
          labelLine: { show: true },
          itemStyle: { borderWidth: 2 },
          emphasis: { disabled: true },
        },
        { type: 'funnel', data: [{ value: 2 }] },
        { type: 'funnel' },
        { type: 'funnel', name: 'untouched' },
      ],
      tooltip: { show: true },
      legend: { left: 'center' },
    } as const;
    const result = mergeFunnelChartOptions(
      generated as unknown as Parameters<typeof mergeFunnelChartOptions>[0],
      {
        showLegend: false,
        legend: { show: true },
        tooltip: { borderWidth: 3 },
        animation: false,
        series: [
          {
            type: 'funnel',
            data: [{ value: 9 }],
            label: { color: 'red' },
            labelLine: { length: 5 },
            itemStyle: { color: 'blue' },
            emphasis: { disabled: false },
          },
          { type: 'funnel' },
          { type: 'funnel' },
        ],
      },
    );
    expect(result).toMatchObject({
      animation: false,
      legend: { show: true, left: 'center' },
      tooltip: { show: true, borderWidth: 3 },
      series: [
        {
          data: [{ value: 9 }],
          label: { show: true, color: 'red' },
          labelLine: { show: true, length: 5 },
          itemStyle: { color: 'blue', borderWidth: 2 },
          emphasis: { disabled: false },
        },
        { data: [{ value: 2 }] },
        { type: 'funnel' },
        { name: 'untouched' },
      ],
    });
    expect(
      mergeFunnelChartOptions({ series: [{ type: 'funnel' }] }, { series: [] }).series,
    ).toEqual([{ type: 'funnel' }]);
  });
  it('filters invalid series and ignores non-record options', () => {
    const generated = {
      series: [null, 1, [], { type: 'funnel' }],
      legend: [],
      tooltip: null,
    } as unknown as Parameters<typeof mergeFunnelChartOptions>[0];
    expect(mergeFunnelChartOptions(generated, {})).toEqual({
      series: [{ type: 'funnel' }],
      legend: {},
      tooltip: {},
    });
  });
});
