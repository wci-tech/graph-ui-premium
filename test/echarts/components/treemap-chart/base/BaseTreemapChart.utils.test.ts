import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveTreemapChartColors,
  createTreemapChartDefinition,
  mergeTreemapChartOptions,
} from '@/components/echarts/components/treemap-chart/base/BaseTreemapChart.utils';
const root = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
  element.style.setProperty('--custom', 'red');
  element.style.setProperty('--nested', 'var(--custom)');
  return element;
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
describe('resolveTreemapChartColors', () => {
  it('resolves defaults and overrides', () => {
    expect(resolveTreemapChartColors(root()).series).toEqual(
      CHART_COLOR_VARIABLES.map(() => '#123456'),
    );
    expect(resolveTreemapChartColors(root(), { series: [] }).series).toEqual(
      CHART_COLOR_VARIABLES.map(() => '#123456'),
    );
    expect(
      resolveTreemapChartColors(root(), {
        ...colors,
        series: [' var(--nested) ', 'var(--missing, blue)'],
      }),
    ).toEqual(colors);
    expect(() => resolveTreemapChartColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
    expect(() => resolveTreemapChartColors(root(), { series: ['var(--missing)'] })).toThrow(
      /Unable to resolve/,
    );
  });
  it('handles missing regex capture', () => {
    const element = root();
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === 'var(--custom)' && pattern instanceof RegExp) return ['var(--custom)'];
      return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
    });
    try {
      expect(
        resolveTreemapChartColors(element, { ...colors, series: ['var(--custom)'] }).series,
      ).toEqual(['var(--custom)']);
    } finally {
      spy.mockRestore();
    }
  });
});

const args = () => ({
  element: root(),
  colors,
  resolveLabelColor: (fill: string) => `text:${fill}`,
  data: {
    series: [
      {
        label: 'Sales',
        data: [
          { name: 'A', value: 10, children: [{ name: 'Child', value: 5 }] },
          {
            name: 'B',
            value: 5,
            itemStyle: { color: 'var(--custom)', borderColor: 'var(--custom)' },
          },
          { name: 'C', value: 2, color: 'green' },
          { name: 'Invalid', value: -1 },
          { name: 'NaN', value: NaN },
        ],
      },
    ],
  },
});
describe('createTreemapChartDefinition', () => {
  it('resolves hierarchy, colors and defaults', () => {
    expect(createTreemapChartDefinition(args())).toMatchObject({
      type: 'treemap',
      showBreadcrumb: true,
      showLabels: true,
      series: [
        {
          color: 'red',
          data: [
            { name: 'A', color: 'red', children: [{ color: 'red' }] },
            { name: 'B', color: 'red', itemStyle: { borderColor: 'red' } },
            { name: 'C', color: 'green' },
          ],
        },
      ],
    });
    expect(() =>
      createTreemapChartDefinition({ ...args(), colors: { ...colors, series: [] } }),
    ).toThrow(/series color/);
  });
  it('supports native label colors and explicit options', () => {
    const valueFormatter = (v: number) => `v=${v}`;
    const definition = createTreemapChartDefinition({
      ...args(),
      options: {
        showDataLabels: false,
        boldLabels: true,
        spacing: 4,
        borderWidth: 2,
        minimumLabelValue: 3,
        showTooltipValue: false,
        valueFormatter,
        chartBackground: 'var(--custom)',
        showUpperLabels: false,
        showBreadcrumb: false,
        leafDepth: null,
        visibleMin: 2,
        roam: false,
        nodeClick: false,
        drillDownIcon: 'x',
        valueSuffix: '%',
        series: { type: 'treemap', label: { color: 'purple' } },
      },
    });
    expect(definition).toMatchObject({
      showLabels: false,
      boldLabels: true,
      spacing: 4,
      borderWidth: 2,
      minimumLabelValue: 3,
      showTooltipValue: false,
      valueFormatter,
      chartBackground: 'red',
      showUpperLabels: false,
      showBreadcrumb: false,
      leafDepth: null,
      visibleMin: 2,
      roam: false,
      nodeClick: false,
      drillDownIcon: 'x',
      valueSuffix: '%',
    });
    expect(definition.series[0]?.data[0]).not.toHaveProperty('label');
  });
  it('inherits explicit series colors and supports multiple series', () => {
    const definition = createTreemapChartDefinition({
      ...args(),
      data: {
        series: [
          { label: 'A', color: 'var(--custom)', data: [{ name: 'A', value: 1 }] },
          { label: 'B', data: [{ name: 'B', value: 2 }] },
        ],
      },
      options: { series: [{ type: 'treemap', label: { color: 'black' } }] },
    });
    expect(definition).toMatchObject({
      showBreadcrumb: false,
      series: [
        { color: 'red', data: [{ color: 'red' }] },
        { color: 'blue', data: [{ color: 'blue' }] },
      ],
    });
  });
});
describe('mergeTreemapChartOptions', () => {
  it('merges series levels and tooltip styles', () => {
    const formatter = vi.fn();
    const generated = {
      series: [
        {
          type: 'treemap' as const,
          label: { show: true },
          levels: [{ itemStyle: { borderWidth: 2 }, upperLabel: { show: true } }],
        },
        { type: 'treemap' as const },
      ],
      tooltip: { formatter, textStyle: { fontSize: 12 } },
    };
    expect(
      mergeTreemapChartOptions(
        generated,
        {
          height: 300,
          tooltip: {
            backgroundColor: 'var(--custom)',
            borderColor: 'var(--custom)',
            textStyle: { color: 'var(--custom)' },
          },
          series: {
            type: 'treemap',
            label: { color: 'blue' },
            levels: [{ itemStyle: { gapWidth: 3 } }],
          },
        },
        root(),
      ),
    ).toMatchObject({
      height: 300,
      tooltip: {
        formatter,
        backgroundColor: 'red',
        borderColor: 'red',
        textStyle: { color: 'red', fontSize: 12 },
      },
      series: [
        {
          label: { show: true, color: 'blue' },
          levels: [{ itemStyle: { borderWidth: 2, gapWidth: 3 }, upperLabel: { show: true } }],
        },
        { type: 'treemap' },
      ],
    });
    expect(mergeTreemapChartOptions(generated).series).toEqual(generated.series);
    expect(mergeTreemapChartOptions({}, { tooltip: [{ show: false }] })).toMatchObject({
      tooltip: [{ show: false }],
    });
    expect(
      mergeTreemapChartOptions(
        { series: { type: 'treemap' }, tooltip: { formatter } },
        { series: [{ type: 'treemap' }], tooltip: { valueFormatter: () => 'x' } },
      ).tooltip,
    ).not.toHaveProperty('formatter');
  });
});
