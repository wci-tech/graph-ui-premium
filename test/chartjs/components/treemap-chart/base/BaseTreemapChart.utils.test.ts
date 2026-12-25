import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveTreemapChartColors,
  createTreemapChartData,
  createTreemapChartOptions,
} from '@/components/chartjs/components/treemap-chart/base/BaseTreemapChart.utils';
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

const data = [
  { label: 'A', value: 10, group: 'G', color: 'var(--custom)' },
  { label: 'B', value: 5, group: 'G' },
  { label: 'C', value: 2 },
  { label: 'Invalid', value: -1 },
  { label: 'NaN', value: NaN },
];
const args = () => ({
  data,
  colors,
  rootElement: root(),
  resolveLabelColor: (fill: string) => `text:${fill}`,
});
type Dataset = {
  backgroundColor: (context: unknown) => string;
  hoverBackgroundColor: (context: unknown) => string;
  captions: { formatter: (context: unknown) => string; color: (context: unknown) => string };
  labels: { formatter: (context: unknown) => string[]; color: (context: unknown) => string };
};
const dataset = (options?: Parameters<typeof createTreemapChartData>[0]['options']) =>
  createTreemapChartData({ ...args(), ...(options ? { options } : {}) })
    .datasets?.[0] as unknown as Dataset;
const leaf = { _data: { leafKey: 'leaf-0' }, isLeaf: true, v: 10 };
const group = { g: 'G', isLeaf: false, v: 15 };
describe('createTreemapChartData', () => {
  it('filters invalid values and creates grouped source data', () => {
    expect(createTreemapChartData(args())).toMatchObject({
      datasets: [
        {
          groups: ['groupName', 'leafKey'],
          tree: [
            { label: 'A', value: 10 },
            { label: 'B', value: 5 },
            { label: 'C', value: 2 },
          ],
        },
      ],
    });
    expect(createTreemapChartData({ ...args(), data: [{ label: 'Zero', value: 0 }] })).toEqual({
      datasets: [],
    });
    expect(
      createTreemapChartData({ ...args(), data: [{ label: 'A', value: 10 }] }).datasets?.[0],
    ).not.toHaveProperty('groups');
    expect(
      createTreemapChartData({
        ...args(),
        options: {
          showDataLabels: false,
          boldLabels: true,
          spacing: 4,
          borderWidth: 2,
          borderRadius: 3,
        },
      }),
    ).toMatchObject({
      datasets: [
        {
          spacing: 4,
          borderWidth: 2,
          borderRadius: 3,
          labels: { display: false },
          captions: { display: false, font: { weight: 'bold' } },
        },
      ],
    });
  });
  it('resolves native leaf and group callbacks', () => {
    const d = dataset({ minimumLabelValue: 0, valueSuffix: '%' });
    expect(d.backgroundColor({ raw: leaf, dataIndex: 0 })).toBe('red');
    expect(d.hoverBackgroundColor({ raw: { _data: { leafKey: 'leaf-2' } }, dataIndex: 0 })).toBe(
      'red',
    );
    expect(d.labels.color({ raw: leaf })).toBe('text:red');
    expect(d.captions.color({ raw: group })).toBe('text:red');
    expect(d.captions.formatter({ raw: group })).toBe('G');
    expect(d.captions.formatter({ raw: leaf })).toBe('');
    expect(d.labels.formatter({ raw: leaf })).toEqual(['A', '10%']);
    expect(d.labels.formatter({ raw: group })).toEqual([]);
    expect(d.labels.formatter({ raw: leaf, type: 'dataset' })).toEqual([]);
    expect(d.labels.formatter({ dataset: { data: [leaf] }, dataIndex: 0 })).toEqual(['A', '10%']);
    expect(d.labels.formatter({ dataIndex: 0 })).toEqual([]);
    expect(
      d.labels.formatter({ raw: { _data: { children: [{ children: [{ leafKey: 'leaf-0' }] }] } } }),
    ).toEqual(['A', '10%']);
    expect(d.labels.formatter({ raw: { _data: { children: [null, {}] } } })).toEqual([]);
    expect(
      d.captions.formatter({
        raw: { isLeaf: false, _data: { children: [{ leafKey: 'leaf-0' }] } },
      }),
    ).toBe('G');
    expect(d.captions.formatter({ raw: { isLeaf: false } })).toBe('');
    expect(d.captions.formatter({ raw: { g: 'G', l: 0 } })).toBe('G');
    expect(d.captions.formatter({ raw: { g: 'G' } })).toBe('G');
    expect(d.backgroundColor({ dataIndex: 1 })).toBe('blue');
    expect(d.backgroundColor({ dataIndex: -1 })).toBe('red');
    expect(d.backgroundColor({ dataIndex: NaN })).toBe('red');
    expect(dataset({ minimumLabelValue: 20 }).labels.formatter({ raw: leaf })).toEqual([]);
    expect(
      dataset({ minimumLabelValue: 0, valueFormatter: (v) => `v=${v}` }).labels.formatter({
        raw: leaf,
      }),
    ).toEqual(['A', 'v=10']);
    const empty = createTreemapChartData({ ...args(), colors: { ...colors, series: [] } })
      .datasets?.[0] as unknown as Dataset;
    expect(() => empty.backgroundColor({ dataIndex: 0 })).toThrow(/series color/);
  });
});
describe('createTreemapChartOptions', () => {
  it('merges native options and disabled plugins', () => {
    expect(createTreemapChartOptions(args())).toMatchObject({
      responsive: true,
      plugins: { legend: { display: false }, datalabels: { display: false } },
    });
    const onClick = vi.fn();
    expect(
      createTreemapChartOptions({
        ...args(),
        options: {
          chartBackground: 'var(--custom)',
          height: 300,
          boldLegends: true,
          showLegend: true,
          onClick,
          plugins: { tooltip: { backgroundColor: 'var(--custom)' } },
        },
      }),
    ).toMatchObject({
      chartBackground: 'red',
      height: 300,
      onClick,
      plugins: {
        legend: { display: true, labels: { font: { weight: 'bold' } } },
        tooltip: { backgroundColor: 'red' },
      },
    });
    type Options = NonNullable<Parameters<typeof createTreemapChartOptions>[0]['options']>;
    expect(
      createTreemapChartOptions({
        ...args(),
        options: {
          animation: false,
          plugins: { legend: false, tooltip: false, datalabels: false },
        } as unknown as Options,
      }),
    ).toMatchObject({
      animation: false,
      plugins: { legend: false, tooltip: false, datalabels: false },
    });
    expect(
      createTreemapChartOptions({
        ...args(),
        options: { boldLegends: false, plugins: { legend: { display: true } } },
      }),
    ).toMatchObject({
      plugins: { legend: { display: true, labels: { font: { weight: 'normal' } } } },
    });
  });
  it('executes tooltip callbacks', () => {
    type Callbacks = {
      title: (items: unknown[]) => string;
      label: (item: unknown) => string;
      afterLabel: (item: unknown) => string;
    };
    const get = (showTooltipValue: boolean) =>
      (
        createTreemapChartOptions({ ...args(), options: { showTooltipValue, valueSuffix: '%' } })[
          'plugins'
        ] as unknown as { tooltip: { callbacks: Callbacks } }
      ).tooltip.callbacks;
    const c = get(true);
    expect(c.title([])).toBe('');
    expect(c.title([{ raw: leaf }])).toBe('A');
    expect(c.title([{ raw: group }])).toBe('G');
    expect(c.title([{}])).toBe('Treemap item');
    expect(c.label({ raw: leaf })).toBe('Value: 10%');
    expect(c.label({ raw: group })).toBe('Value: 15%');
    expect(c.label({})).toBe('');
    expect(get(false).label({ raw: leaf })).toBe('');
    expect(c.afterLabel({ raw: leaf })).toBe('Group: G');
    expect(c.afterLabel({ raw: group })).toBe('');
    expect(c.afterLabel({})).toBe('');
  });
});
