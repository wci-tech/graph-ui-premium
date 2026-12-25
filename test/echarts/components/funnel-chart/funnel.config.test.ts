import { describe, expect, it, vi } from 'vitest';

import { FUNNEL_CHART_CONFIG } from '@/components/echarts/components/funnel-chart/base/BaseFunnelChart.constants';
import { createFunnelChartDefinition } from '@/components/echarts/components/funnel-chart/base/BaseFunnelChart.utils';
import { getFunnelConfig } from '@/components/echarts/components/funnel-chart/funnel.config';

type Definition = Parameters<typeof getFunnelConfig>[0];

type NativeConfig = {
  series: {
    label: {
      formatter: (params: { name: string; value: unknown }) => string;
    };
  }[];
  tooltip: {
    formatter: (params: unknown) => string;
  };
};

const colors = {
  series: ['red', 'blue'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};

const createDefinition = (overrides: Partial<Definition> = {}): Definition => ({
  ...createFunnelChartDefinition({
    element: document.createElement('div'),
    colors,
    resolveLabelColor: () => 'white',
    data: {
      labels: ['A', 'B'],
      series: [{ label: 'Sales', data: [10, 5] }],
    },
  }),
  ...overrides,
});

const getNativeConfig = (definition = createDefinition()) =>
  getFunnelConfig(definition) as unknown as NativeConfig;

const getLabelFormatter = (data: number[]) => {
  const definition = createDefinition();
  const item = definition.series[0]!;

  return getNativeConfig({
    ...definition,
    series: [{ ...item, data }],
  }).series[0]!.label.formatter;
};

describe('getFunnelConfig', () => {
  it('creates default funnel configuration', () => {
    const definition = createDefinition();
    const config = getFunnelConfig(definition);

    expect(config).toMatchObject({
      color: colors.series,
      animation: true,
      animationDuration: FUNNEL_CHART_CONFIG.animationDuration,
      animationDurationUpdate: FUNNEL_CHART_CONFIG.animationDuration,
      animationEasing: 'cubicOut',
      animationEasingUpdate: 'cubicOut',
      grid: { show: false },
      xAxis: { show: false, type: 'value' },
      yAxis: { show: false, type: 'category' },
      tooltip: {
        trigger: 'item',
        confine: true,
        backgroundColor: colors.tooltipBackground,
        borderColor: colors.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: colors.tooltipText },
      },
      legend: {
        show: true,
        bottom: FUNNEL_CHART_CONFIG.legendBottom,
        left: 'center',
        type: 'scroll',
        icon: 'circle',
        itemWidth: FUNNEL_CHART_CONFIG.legendBoxWidth,
        itemHeight: FUNNEL_CHART_CONFIG.legendBoxHeight,
        itemGap: FUNNEL_CHART_CONFIG.legendPadding,
        pageIconColor: colors.axisText,
        pageIconInactiveColor: colors.axisLine,
        pageTextStyle: { color: colors.axisText },
        textStyle: {
          color: colors.axisText,
          fontSize: FUNNEL_CHART_CONFIG.legendFontSize,
          fontWeight: 'normal',
        },
      },
      series: [
        {
          id: 'funnel-series-0',
          name: 'Sales',
          type: 'funnel',
          orient: 'vertical',
          left: FUNNEL_CHART_CONFIG.left,
          right: FUNNEL_CHART_CONFIG.right,
          top: FUNNEL_CHART_CONFIG.top,
          bottom: FUNNEL_CHART_CONFIG.bottom,
          min: FUNNEL_CHART_CONFIG.min,
          max: 10,
          minSize: definition.minSize,
          maxSize: definition.maxSize,
          sort: definition.sort,
          gap: definition.gap,
          funnelAlign: definition.funnelAlign,
          label: {
            show: true,
            position: 'inside',
            color: colors.tooltipText,
            fontSize: FUNNEL_CHART_CONFIG.labelFontSize,
            fontWeight: 'normal',
            lineHeight: FUNNEL_CHART_CONFIG.labelLineHeight,
          },
          labelLine: {
            show: true,
            length: FUNNEL_CHART_CONFIG.labelLineLength,
            length2: FUNNEL_CHART_CONFIG.labelLineLength2,
            lineStyle: {
              color: colors.axisLine,
              width: 1,
              type: 'solid',
            },
          },
          emphasis: { disabled: true },
          itemStyle: {
            borderColor: colors.axisLine,
            borderWidth: FUNNEL_CHART_CONFIG.borderWidth,
          },
          data: [
            {
              name: 'A',
              value: 10,
              itemStyle: { color: 'red' },
              label: { color: 'white' },
            },
            {
              name: 'B',
              value: 5,
              itemStyle: { color: 'blue' },
              label: { color: 'white' },
            },
          ],
        },
      ],
    });

    expect(config).not.toHaveProperty('backgroundColor');
    expect(config.color).not.toBe(definition.funnelChartColors.series);
  });

  it('supports horizontal orientation and custom styling', () => {
    expect(
      getFunnelConfig(
        createDefinition({
          horizontal: true,
          showLegend: false,
          showDataLabels: false,
          boldLabels: true,
          boldLegends: true,
          chartBackground: 'red',
          funnelAlign: 'left',
          minSize: '10%',
          maxSize: '90%',
          sort: 'ascending',
          gap: 8,
        }),
      ),
    ).toMatchObject({
      backgroundColor: 'red',
      legend: {
        show: false,
        textStyle: { fontWeight: 'bold' },
      },
      series: [
        {
          orient: 'horizontal',
          bottom: FUNNEL_CHART_CONFIG.bottomWithoutLegend,
          funnelAlign: 'left',
          minSize: '10%',
          maxSize: '90%',
          sort: 'ascending',
          gap: 8,
          label: {
            show: false,
            fontWeight: 'bold',
          },
        },
      ],
    });
  });

  it('supports multiple series and fallback series names', () => {
    const definition = createDefinition();
    const item = definition.series[0]!;

    expect(
      getFunnelConfig({
        ...definition,
        series: [
          item,
          {
            ...item,
            label: '',
            data: [20, 10],
          },
        ],
      }),
    ).toMatchObject({
      series: [
        {
          id: 'funnel-series-0',
          name: 'Sales',
          max: 10,
        },
        {
          id: 'funnel-series-1',
          name: FUNNEL_CHART_CONFIG.name,
          max: 20,
        },
      ],
    });
  });

  it('supports empty series', () => {
    expect(getFunnelConfig(createDefinition({ series: [] }))).toMatchObject({
      series: [],
    });
  });

  it('resolves missing stage values, colors and label colors', () => {
    const definition = createDefinition();
    const item = definition.series[0]!;

    expect(
      getFunnelConfig({
        ...definition,
        labels: ['A', 'B', 'C'],
        series: [
          {
            ...item,
            data: [10],
            colors: ['green'],
            labelColors: ['yellow'],
          },
        ],
      }),
    ).toMatchObject({
      series: [
        {
          data: [
            {
              name: 'A',
              value: 10,
              itemStyle: { color: 'green' },
              label: { color: 'yellow' },
            },
            {
              name: 'B',
              value: 0,
              itemStyle: { color: 'blue' },
              label: { color: colors.tooltipText },
            },
            {
              name: 'C',
              value: 0,
              itemStyle: { color: 'red' },
              label: { color: colors.tooltipText },
            },
          ],
        },
      ],
    });
  });

  it.each([
    { data: [10, 5], max: 10 },
    { data: [NaN, Infinity, -Infinity, 20], max: 20 },
    { data: [NaN, Infinity], max: 1 },
    { data: [0, 0], max: 1 },
    { data: [-10, -20], max: 1 },
    { data: [], max: 1 },
    { data: [0.5, 0.25], max: 0.5 },
  ])('resolves maximum stage value for $data', ({ data, max }) => {
    const definition = createDefinition();

    expect(
      getFunnelConfig({
        ...definition,
        series: [
          {
            ...definition.series[0]!,
            data,
          },
        ],
      }),
    ).toMatchObject({
      series: [{ max }],
    });
  });
});

describe('funnel label formatter', () => {
  it.each([
    { data: [100, 50], value: 100, expected: 'A\n100%' },
    { data: [100, 50], value: 50, expected: 'A\n50%' },
    { data: [100, 50], value: 25, expected: 'A\n25%' },
    { data: [3, 1], value: 1, expected: 'A\n33%' },
    { data: [3, 2], value: 2, expected: 'A\n67%' },
    { data: [100, 50], value: '50', expected: 'A\n50%' },
    { data: [100, 50], value: 0, expected: 'A\n0%' },
    { data: [100, 50], value: NaN, expected: 'A\n0%' },
    { data: [100, 50], value: Infinity, expected: 'A\n0%' },
    { data: [100, 50], value: -Infinity, expected: 'A\n0%' },
    { data: [100, 50], value: 'invalid', expected: 'A\n0%' },
    { data: [0, 0], value: 10, expected: 'A\n0%' },
    { data: [-10, -20], value: 10, expected: 'A\n0%' },
    { data: [], value: 10, expected: 'A\n0%' },
    { data: [1, 0.5], value: 0.5, expected: 'A\n50%' },
    { data: [0.8, 0.4], value: 0.4, expected: 'A\n40%' },
    { data: [1, 0.333], value: 0.333, expected: 'A\n33%' },
    { data: [NaN, Infinity, 100], value: 50, expected: 'A\n50%' },
  ])('formats percentage for $value with stages $data', ({ data, value, expected }) => {
    const formatter = getLabelFormatter(data);

    expect(formatter({ name: 'A', value })).toBe(expected);
  });

  it('preserves the stage name', () => {
    const formatter = getLabelFormatter([100, 50]);

    expect(
      formatter({
        name: 'Completed Sales',
        value: 50,
      }),
    ).toBe('Completed Sales\n50%');
  });
});

describe('funnel tooltip formatter', () => {
  const formatter = () => getNativeConfig().tooltip.formatter;

  it('formats a single tooltip item with a marker and numeric value', () => {
    const marker = '<span>●</span>';

    expect(
      formatter()({
        name: 'A',
        seriesName: 'Sales',
        value: 1000,
        marker,
      }),
    ).toBe(`A<br/>${marker}Sales: ${Number(1000).toLocaleString()}`);
  });

  it('formats multiple tooltip items', () => {
    expect(
      formatter()([
        {
          name: 'A',
          seriesName: 'Sales',
          value: 100,
          marker: '● ',
        },
        {
          name: 'B',
          seriesName: 'Forecast',
          value: 50,
          marker: '■ ',
        },
      ]),
    ).toBe('A<br/>● Sales: 100<br/>■ Forecast: 50');
  });

  it('formats string values and ignores non-string markers', () => {
    expect(
      formatter()({
        name: 'A',
        seriesName: 'Sales',
        value: 'Completed',
        marker: {},
      }),
    ).toBe('A<br/>Sales: Completed');
  });

  it('uses fallback names and missing values', () => {
    expect(formatter()({})).toBe(`${FUNNEL_CHART_CONFIG.name}: `);

    expect(
      formatter()({
        name: 'A',
        seriesName: undefined,
        value: undefined,
      }),
    ).toBe(`A<br/>${FUNNEL_CHART_CONFIG.name}: `);

    expect(
      formatter()({
        name: null,
        seriesName: null,
        value: null,
        marker: null,
      }),
    ).toBe(`${FUNNEL_CHART_CONFIG.name}: `);
  });

  it('preserves zero and empty string values', () => {
    expect(
      formatter()({
        name: 'A',
        seriesName: 'Sales',
        value: 0,
      }),
    ).toBe('A<br/>Sales: 0');

    expect(
      formatter()({
        name: '',
        seriesName: '',
        value: '',
      }),
    ).toBe(': ');
  });

  it('handles empty tooltip arrays', () => {
    expect(formatter()([])).toBe('');
  });

  it('escapes HTML entities in titles, series names and values', () => {
    const value = `&<>"'`;
    const escaped = '&amp;&lt;&gt;&quot;&#39;';

    expect(
      formatter()({
        name: value,
        seriesName: value,
        value,
        marker: '<span>●</span>',
      }),
    ).toBe(`${escaped}<br/><span>●</span>${escaped}: ${escaped}`);
  });

  it('preserves ordinary text without HTML entities', () => {
    expect(
      formatter()({
        name: 'Stage A',
        seriesName: 'Sales',
        value: 'Pending',
      }),
    ).toBe('Stage A<br/>Sales: Pending');
  });

  it('returns the original character when an HTML entity is missing', () => {
    const format = formatter();
    const originalReplace = String.prototype.replace;

    const spy = vi.spyOn(String.prototype, 'replace').mockImplementation(function (
      this: string,
      ...args: Parameters<typeof String.prototype.replace>
    ): string {
      const [searchValue, replaceValue] = args;

      if (
        String(this) === 'Unknown' &&
        searchValue instanceof RegExp &&
        typeof replaceValue === 'function'
      ) {
        return replaceValue('Unknown');
      }

      return Reflect.apply(originalReplace, this, args) as string;
    });

    try {
      expect(
        format({
          name: 'Unknown',
          seriesName: 'Sales',
          value: 10,
        }),
      ).toBe('Unknown<br/>Sales: 10');
    } finally {
      spy.mockRestore();
    }
  });
});
