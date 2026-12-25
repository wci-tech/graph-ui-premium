import { expect, it, vi } from 'vitest';

import { getWaterfallConfig } from '@/components/echarts/components/waterfall-chart/waterfall.config';
import { createWaterfallChartDefinition } from '@/components/echarts/components/waterfall-chart/base/BaseWaterfallChart.utils';

type ConfigDefinition = Parameters<typeof getWaterfallConfig>[0];

const colors = {
  series: ['green', 'red', 'blue'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};

const createDefinition = () =>
  createWaterfallChartDefinition({
    element: document.createElement('div'),
    data: {
      labels: ['<&"\'>', 'Gain', 'Loss'],
      data: [10, 5, -3],
    },
    colors,
  });

const resolveConfig = (definition: unknown) => getWaterfallConfig(definition as ConfigDefinition);

const getTooltipFormatter = (config: ReturnType<typeof getWaterfallConfig>) =>
  (
    config.tooltip as unknown as {
      formatter: (params: unknown) => string;
    }
  ).formatter;

it('builds helper and visible series and formats labels and tooltips', () => {
  const definition = createDefinition();
  const config = resolveConfig(definition);

  expect(config.series).toMatchObject([
    {
      id: 'waterfall-helper-series',
      data: [0, 10, 12],
      animation: false,
    },
    {
      id: 'waterfall-value-series',
    },
  ]);

  const series = config.series as unknown as {
    label: {
      formatter: (params: { dataIndex: number }) => string;
    };
  }[];

  const label = series[1]!.label.formatter;

  expect([0, 1, 2, 99].map((dataIndex) => label({ dataIndex }))).toEqual(['10', '+5', '-3', '']);

  const tooltip = getTooltipFormatter(config);

  expect(tooltip({ dataIndex: 0 })).toContain('&lt;&amp;&quot;&#39;&gt;');

  expect(
    tooltip([
      {
        seriesId: 'waterfall-helper-series',
        dataIndex: 1,
      },
      {
        dataIndex: 1,
      },
    ]),
  ).toContain('Change: +5');

  expect(tooltip({ dataIndex: 2 })).toContain('Change: -3');

  for (const value of [
    null,
    {},
    { dataIndex: 99 },
    { dataIndex: '0' },
    { dataIndex: 0, seriesName: 'Waterfall Helper' },
  ]) {
    expect(tooltip(value)).toBe('');
  }

  expect(
    resolveConfig({
      ...definition,
      labels: [],
      barWidth: 20,
      chartBackground: 'red',
      boldLabels: true,
      boldLegends: true,
      showLegend: true,
      waterfallChartColors: {
        ...colors,
        series: ['blue'],
      },
    }),
  ).toMatchObject({
    backgroundColor: 'red',
    legend: {
      show: true,
    },
  });

  expect(
    resolveConfig({
      ...definition,
      waterfallChartColors: {
        ...colors,
        series: [],
      },
    }),
  ).toEqual({});
});

it('returns empty configuration when colors are missing', () => {
  const definition = createDefinition();

  expect(
    resolveConfig({
      ...definition,
      waterfallChartColors: undefined,
    }),
  ).toEqual({});
});

it('omits the visible series color when total color is undefined', () => {
  const definition = createDefinition();

  const config = resolveConfig({
    ...definition,
    waterfallChartColors: {
      ...colors,
      series: ['green', 'red', undefined],
    },
  });

  const series = config.series as unknown as {
    itemStyle: Record<string, unknown>;
  }[];

  expect(series[1]?.itemStyle).not.toHaveProperty('color');
  expect(series[1]?.itemStyle).toHaveProperty('borderWidth');
});

it('uses an empty label when the tooltip label is missing', () => {
  const definition = createDefinition();

  const config = resolveConfig({
    ...definition,
    labels: [],
  });

  const tooltip = getTooltipFormatter(config);

  expect(tooltip({ dataIndex: 0 })).toBe('<br/><strong>Total: 10</strong>');

  expect(tooltip({ dataIndex: 1 })).toBe('<br/><strong>Change: +5</strong><br/>Total: 15');
});

it('handles a tooltip data index that becomes invalid after validation', () => {
  const definition = createDefinition();
  const config = resolveConfig(definition);
  const tooltip = getTooltipFormatter(config);

  const getDataIndex = vi.fn().mockReturnValueOnce(0).mockReturnValue(undefined);

  const params = {
    get dataIndex() {
      return getDataIndex();
    },
  };

  expect(tooltip(params)).toBe('');
  expect(getDataIndex).toHaveBeenCalledTimes(2);
});

it('preserves characters without a matching HTML entity', () => {
  const definition = createDefinition();

  const config = resolveConfig({
    ...definition,
    labels: ['Unknown', 'Gain', 'Loss'],
  });

  const tooltip = getTooltipFormatter(config);
  const originalReplace = String.prototype.replace;

  const replaceSpy = vi.spyOn(String.prototype, 'replace').mockImplementation(function (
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
    expect(tooltip({ dataIndex: 0 })).toBe('Unknown<br/><strong>Total: 10</strong>');
  } finally {
    replaceSpy.mockRestore();
  }
});
