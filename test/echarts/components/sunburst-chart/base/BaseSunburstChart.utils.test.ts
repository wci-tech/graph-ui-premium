import { expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  createSunburstChartDefinition,
  getResolvedSunburstChartColors,
  mergeSunburstChartOptions,
} from '@/components/echarts/components/sunburst-chart/base/BaseSunburstChart.utils';
import { getSunburstConfig } from '@/components/echarts/components/sunburst-chart/sunburst.config';
import type { SunburstChartOptions } from '@/components/echarts/components/sunburst-chart/SunburstChart.types';
vi.mock('@/common/utils/heatmapLabelColor.utils', () => ({
  createHeatmapLabelColorResolver:
    (_element: HTMLElement, getAccessibleTextColor: (backgroundColor: string) => string) =>
      (backgroundColor: string) =>
        getAccessibleTextColor(backgroundColor),
}));

const element = document.createElement('div');
const colors = {
  series: ['red', 'blue'],
  label: 'white',
  border: 'black',
  tooltipBackground: 'black',
  tooltipText: 'white',
  tooltipBorder: 'red',
};
it('resolves fallback, shared, legacy and explicit colors', () => {
  expect(getResolvedSunburstChartColors(element).series[0]).toBe('#f5456e');
  const host = document.createElement('div');
  for (const token of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    host.style.setProperty(token, '#123456');
  expect(getResolvedSunburstChartColors(host).label).toBe('#123456');
  const legacyHost = document.createElement('div');
  for (const token of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    legacyHost.style.setProperty(token, '#123456');
  legacyHost.style.setProperty('--sunburst-chart-label-color', 'red');
  legacyHost.style.setProperty('--sunburst-chart-primary-color', 'blue');
  expect(getResolvedSunburstChartColors(legacyHost)).toMatchObject({
    label: 'red',
    series: expect.arrayContaining(['blue']),
  });
  const customHost = document.createElement('div');
  customHost.style.setProperty('--custom', 'var(--missing, green)');
  expect(
    getResolvedSunburstChartColors(customHost, { ...colors, series: [' var(--custom) '] }).series,
  ).toEqual(['green']);
  expect(() => getResolvedSunburstChartColors(customHost, { label: 'var(--missing)' })).toThrow(
    'Unable to resolve CSS color variable',
  );
});
it('normalizes hierarchy without mutating input and supports all data sources', () => {
  const series = [
    {
      name: 'Named',
      data: [
        { name: 'A', children: [{ name: 'Child', value: 1 }] },
        { name: 'B', itemStyle: { color: 'green', borderColor: 'var(--missing, black)' } },
        { name: 'C', color: 'orange' },
      ],
    },
  ];
  const input = { element, colors, series };
  const definition = createSunburstChartDefinition(input);
  expect(definition.series).toMatchObject([
    {
      name: 'Named',
      data: [
        { color: 'red', children: [{ color: 'red' }] },
        { color: 'green', itemStyle: { borderColor: 'black' } },
        { color: 'orange' },
      ],
    },
  ]);
  expect(series[0]?.data[0]).not.toHaveProperty('color');
  expect(createSunburstChartDefinition({ element, colors, data: { series } }).series).toEqual(
    definition.series,
  );
  expect(
    createSunburstChartDefinition({ element, colors, data: { datasets: series } }).series,
  ).toEqual(definition.series);
  expect(createSunburstChartDefinition({ element, colors }).series).toEqual([]);
  expect(
    createSunburstChartDefinition({
      element,
      colors: { ...colors, series: [] },
      series: [{ data: [{ name: 'A' }] }],
    }).series,
  ).toMatchObject([{ color: '#f5456e', data: [{ color: '#f5456e' }] }]);
  expect(
    createSunburstChartDefinition({
      element,
      colors,
      series: [{ label: 'L', color: 'blue', data: [{ name: 'A' }] }],
      options: {
        showLabels: false,
        boldLabels: true,
        labelRotate: 30,
        labelPosition: 'outside',
        radius: 50,
        sort: 'asc',
        nodeClick: false,
        emphasisFocus: 'self',
        valueSuffix: '%',
        chartBackground: 'var(--missing, white)',
      },
    }),
  ).toMatchObject({
    chartBackground: 'white',
    showLabels: false,
    series: [{ name: 'L', color: 'blue', data: [{ color: 'blue' }] }],
  });
});
it('uses fallback palette when shared color variables are empty', () => {
  const mapSpy = vi
    .spyOn(CHART_COLOR_VARIABLES, 'map')
    .mockReturnValue([]);

  try {
    expect(
      getResolvedSunburstChartColors(document.createElement('div')).series,
    ).toEqual([
      '#f5456e',
      '#3d9eff',
      '#59cc26',
      '#ffae00',
      '#ff784d',
    ]);
  } finally {
    mapSpy.mockRestore();
  }
});

it('merges custom levels when generated levels are missing', () => {
  const contrast = vi.fn(() => 'white');

  expect(
    mergeSunburstChartOptions(
      {
        series: {
          type: 'sunburst',
          data: [{ name: 'A', value: 10 }],
        },
      },
      {
        series: {
          type: 'sunburst',
          levels: [
            {
              itemStyle: { borderWidth: 2 },
              label: { color: 'red' },
            },
          ],
        },
      },
      element,
      contrast,
    ).series,
  ).toMatchObject([
    {
      type: 'sunburst',
      levels: [
        {
          itemStyle: { borderWidth: 2 },
          label: { color: 'red' },
        },
      ],
    },
  ]);
});

it('merges native series without custom levels', () => {
  const contrast = vi.fn(() => 'white');

  expect(
    mergeSunburstChartOptions(
      {
        series: {
          type: 'sunburst',
          data: [{ name: 'A', value: 10 }],
        },
      },
      {
        series: {
          type: 'sunburst',
          itemStyle: { borderWidth: 3 },
        },
      },
      element,
      contrast,
    ).series,
  ).toMatchObject([
    {
      type: 'sunburst',
      itemStyle: { borderWidth: 3 },
      data: [{ name: 'A', value: 10 }],
    },
  ]);
});

it('returns custom series when generated series is empty', () => {
  const contrast = vi.fn(() => 'white');

  expect(
    mergeSunburstChartOptions(
      { series: [] },
      {
        series: [
          {
            type: 'sunburst',
            data: [{ name: 'A', value: 10 }],
          },
        ],
      },
      element,
      contrast,
    ).series,
  ).toMatchObject([
    {
      type: 'sunburst',
      data: [{ name: 'A', value: 10 }],
    },
  ]);
});

it('preserves generated series when matching overrides are missing', () => {
  const contrast = vi.fn(() => 'white');

  const generated = {
    series: [
      {
        type: 'sunburst' as const,
        data: [{ name: 'A', value: 10 }],
      },
      {
        type: 'sunburst' as const,
        data: [{ name: 'B', value: 20 }],
      },
    ],
  };

  expect(
    mergeSunburstChartOptions(
      generated,
      {
        series: [
          {
            type: 'sunburst',
            itemStyle: { borderWidth: 2 },
          },
        ],
      },
      element,
      contrast,
    ).series,
  ).toMatchObject([
    {
      type: 'sunburst',
      itemStyle: { borderWidth: 2 },
      data: [{ name: 'A', value: 10 }],
    },
    {
      type: 'sunburst',
      data: [{ name: 'B', value: 20 }],
    },
  ]);
});

it('resolves label position and fill from individual nodes', () => {
  const contrast = vi.fn(() => 'white');

  const result = mergeSunburstChartOptions(
    {
      series: {
        type: 'sunburst',
        label: { position: 'outside' },
        itemStyle: { color: 'blue' },
        data: [
          {
            name: 'A',
            value: 10,
            label: { position: 'inside' },
            itemStyle: { color: 'red' },
          },
          {
            name: 'B',
            value: 20,
            label: { position: 'outside' },
            itemStyle: { color: 'green' },
          },
        ],
      },
    },
    undefined,
    element,
    contrast,
  );

  expect(result.series).toMatchObject([
    {
      data: [
        {
          name: 'A',
          label: {
            position: 'inside',
            color: 'white',
          },
        },
        {
          name: 'B',
          label: {
            position: 'outside',
          },
        },
      ],
    },
  ]);

  expect(contrast).toHaveBeenCalledWith('red');
  expect(contrast).not.toHaveBeenCalledWith('green');
});

it('resolves label position and fill from hierarchy levels', () => {
  const contrast = vi.fn(() => 'white');

  const result = mergeSunburstChartOptions(
    {
      series: {
        type: 'sunburst',
        label: { position: 'outside' },
        itemStyle: { color: 'blue' },
        levels: [
          {},
          {
            label: { position: 'inside' },
            itemStyle: {
              color: 'green',
              opacity: 0.5,
            },
          },
        ],
        data: [{ name: 'A', value: 10 }],
      },
    },
    undefined,
    element,
    contrast,
  );

  expect(result.series).toMatchObject([
    {
      data: [
        {
          name: 'A',
          label: { color: 'white' },
        },
      ],
    },
  ]);

  expect(contrast).toHaveBeenCalledWith('green');
});

it('resolves label position and fill from series defaults', () => {
  const contrast = vi.fn(() => 'white');

  const result = mergeSunburstChartOptions(
    {
      series: {
        type: 'sunburst',
        label: { position: 'inside' },
        itemStyle: {
          color: 'blue',
          opacity: 0.8,
        },
        data: [{ name: 'A', value: 10 }],
      },
    },
    undefined,
    element,
    contrast,
  );

  expect(result.series).toMatchObject([
    {
      data: [
        {
          name: 'A',
          label: { color: 'white' },
        },
      ],
    },
  ]);

  expect(contrast).toHaveBeenCalledWith('blue');
});

it('uses inside label position when no position is configured', () => {
  const contrast = vi.fn(() => 'white');

  expect(
    mergeSunburstChartOptions(
      {
        series: {
          type: 'sunburst',
          data: [
            {
              name: 'A',
              value: 10,
              itemStyle: { color: 'red' },
            },
            {
              name: 'B',
              value: 20,
            },
          ],
        },
      },
      undefined,
      element,
      contrast,
    ).series,
  ).toMatchObject([
    {
      data: [
        {
          name: 'A',
          label: { color: 'white' },
        },
        {
          name: 'B',
          value: 20,
        },
      ],
    },
  ]);

  expect(contrast).toHaveBeenCalledTimes(1);
});

it('preserves explicit node and level label colors', () => {
  const contrast = vi.fn(() => 'white');

  const result = mergeSunburstChartOptions(
    {
      series: {
        type: 'sunburst',
        levels: [
          {},
          {},
          {
            label: { color: 'yellow' },
          },
        ],
        data: [
          {
            name: 'A',
            label: { color: 'pink' },
            itemStyle: { color: 'red' },
            children: [
              {
                name: 'B',
                value: 10,
                itemStyle: { color: 'blue' },
              },
            ],
          },
        ],
      },
    },
    undefined,
    element,
    contrast,
  );

  expect(result.series).toMatchObject([
    {
      data: [
        {
          name: 'A',
          label: { color: 'pink' },
          children: [{ name: 'B' }],
        },
      ],
    },
  ]);

  expect(contrast).not.toHaveBeenCalled();
});
it('merges native overrides and preserves tree and explicit label colors', () => {
  const generated = getSunburstConfig(
    createSunburstChartDefinition({
      element,
      colors,
      series: [{ data: [{ name: 'A', children: [{ name: 'B', value: 1 }] }] }],
    }),
  );
  const contrast = vi.fn(() => 'white');
  const options: SunburstChartOptions = {
    backgroundColor: 'black',
    tooltip: { textStyle: { fontSize: 14 } },
    series: {
      type: 'sunburst',
      label: { color: 'yellow' },
      itemStyle: { borderWidth: 3 },
      emphasis: { focus: 'self' },
      levels: [{}, { label: { color: 'pink' } }],
    },
  };
  expect(mergeSunburstChartOptions(generated, options, element, contrast)).toMatchObject({
    backgroundColor: 'black',
    tooltip: { textStyle: { fontSize: 14, color: 'white' } },
    series: [
      {
        type: 'sunburst',
        label: { color: 'yellow' },
        data: [{ name: 'A', children: [{ name: 'B' }] }],
      },
    ],
  });
  expect(mergeSunburstChartOptions(generated, undefined, element, contrast).series).toBeDefined();
  expect(
    mergeSunburstChartOptions(
      generated,
      { tooltip: [{ show: false }], series: [] },
      element,
      contrast,
    ).tooltip,
  ).toMatchObject([{ show: false }]);
  expect(mergeSunburstChartOptions({}, undefined, element, contrast).series).toBeUndefined();
  expect(
    mergeSunburstChartOptions({}, { series: { type: 'bar', data: [1] } }, element, contrast).series,
  ).toEqual([{ type: 'bar', data: [1] }]);
  expect(
    mergeSunburstChartOptions({ series: { type: 'sunburst' } }, undefined, element, contrast)
      .series,
  ).toEqual([{ type: 'sunburst' }]);
});
