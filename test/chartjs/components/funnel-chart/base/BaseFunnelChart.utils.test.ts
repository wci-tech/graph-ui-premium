import { Chart } from 'chart.js';
import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveFunnelChartColors,
  createFunnelChartData,
  createFunnelChartOptions,
  createFunnelChartCenterLabelPlugin,
} from '@/components/chartjs/components/funnel-chart/base/BaseFunnelChart.utils';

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
    expect(resolveFunnelChartColors(root(), { series: ['var(--nested)'] }).series).toEqual([
      'var(--custom)',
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

type LabelContext = {
  chart: { data: { labels?: unknown[]; datasets: { data: unknown[] }[] } };
  dataIndex: number;
};
type Formatter = (value: unknown, context: LabelContext) => string;
type LegendCallbacks = {
  labels: { generateLabels: (chart: unknown) => unknown[] };
  onClick: (event: unknown, item: { index?: number }, legend: unknown) => void;
};
type TooltipCallbacks = {
  title: (items: { label?: string }[]) => string;
  label: (context: { raw?: unknown; parsed?: unknown }) => string;
};
const makeChart = () => ({
  ctx: {
    save: vi.fn(),
    restore: vi.fn(),
    setLineDash: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
  },
  chartArea: { left: 0, right: 100, top: 0, bottom: 100 },
  data: { labels: ['A', 'B'], datasets: [{ data: [10, 20] }] },
  getDataVisibility: vi.fn((index: number) => index !== 1),
  getDatasetMeta: () => ({ data: [{ y: 20 }, { y: 40 }, { y: 60 }, { y: 80 }] }),
  toggleDataVisibility: vi.fn(),
  update: vi.fn(),
});
describe('createFunnelChartData', () => {
  it('copies data, cycles colors and formats labels', () => {
    const labels = ['A', 'B', 'C'];
    const data = [10, 20, 30];
    const result = createFunnelChartData({ labels, data, colors });
    expect(result.labels).not.toBe(labels);
    expect(result.datasets?.[0]).toMatchObject({
      label: 'Funnel',
      align: 'center',
      data,
      backgroundColor: ['#abcdef', '#ffffff', '#abcdef'],
      borderColor: ['#222222', '#222222', '#222222'],
    });
    const dataset = result.datasets?.[0] as unknown as { datalabels: { formatter: Formatter } };
    const format = dataset.datalabels.formatter;
    expect(format(10, { chart: { data: { labels, datasets: [{ data }] } }, dataIndex: 0 })).toBe(
      'A\n33%',
    );
    expect(
      format(0.5, { chart: { data: { datasets: [{ data: [0.5, 1, 'invalid'] }] } }, dataIndex: 0 }),
    ).toBe('\n50%');
    expect(format(0, { chart: { data: { labels: [], datasets: [] } }, dataIndex: 0 })).toBe('\n0%');
    expect(format(0, { chart: { data: { datasets: [{ data: [0, -1] }] } }, dataIndex: 0 })).toBe(
      '\n0%',
    );
    expect(
      createFunnelChartData({ labels, data, colors, options: { align: 'left' } }).datasets?.[0],
    ).toMatchObject({ align: 'left' });
  });
});
describe('createFunnelChartOptions', () => {
  it('merges options and sets horizontal and vertical defaults', () => {
    expect(createFunnelChartOptions({ colors })).toMatchObject({
      indexAxis: 'y',
      plugins: { datalabels: { display: false }, legend: { display: true } },
    });
    expect(
      createFunnelChartOptions({
        colors,
        options: {
          indexAxis: 'x',
          crosshair: true,
          boldLabels: false,
          boldLegends: true,
          showLegend: false,
          plugins: {
            tooltip: { enabled: false },
            datalabels: { font: { size: 18 } },
            funnelCrosshair: { width: 3 },
          },
          scales: { x: { display: true } },
        },
      }),
    ).toMatchObject({
      indexAxis: 'x',
      layout: { padding: { bottom: 10 } },
      plugins: {
        crosshair: { enabled: true },
        funnelCrosshair: { width: 3, horizontal: true, enabled: true },
        datalabels: { display: true, font: { weight: '500', size: 18 } },
        legend: { display: false, labels: { font: { weight: 'bold' } } },
        tooltip: { enabled: false },
      },
      scales: { x: { display: true } },
    });
  });
  it('generates legends with array, string and missing background colors', () => {
    const result = createFunnelChartOptions({ colors });
    const legend = (result['plugins'] as unknown as { legend: LegendCallbacks }).legend;
    const chart = makeChart();
    const generate = legend.labels.generateLabels;
    expect(
      generate({
        ...chart,
        data: { labels: ['A', null], datasets: [{ backgroundColor: ['red', 'blue'] }] },
      }),
    ).toMatchObject([
      { text: 'A', fillStyle: 'red', hidden: false },
      { text: '', fillStyle: 'blue', hidden: true },
    ]);
    expect(
      generate({ ...chart, data: { labels: ['A'], datasets: [{ backgroundColor: 'green' }] } }),
    ).toMatchObject([{ fillStyle: 'green' }]);
    expect(generate({ ...chart, data: { labels: ['A'], datasets: [] } })).toMatchObject([
      { fillStyle: '#abcdef' },
    ]);
    expect(generate({ ...chart, data: { datasets: [] } })).toEqual([]);
    legend.onClick({}, {}, { chart });
    expect(chart.update).not.toHaveBeenCalled();
    legend.onClick({}, { index: 1 }, { chart });
    expect(chart.toggleDataVisibility).toHaveBeenCalledWith(1);
    expect(chart.update).toHaveBeenCalledOnce();
  });
  it('formats tooltip labels with raw, parsed and invalid values', () => {
    const result = createFunnelChartOptions({ colors });
    const callbacks = (result['plugins'] as unknown as { tooltip: { callbacks: TooltipCallbacks } })
      .tooltip.callbacks;
    expect(callbacks.title([])).toBe('');
    expect(callbacks.title([{}])).toBe('');
    expect(callbacks.title([{ label: 'A' }])).toBe('A');
    expect(callbacks.label({ raw: 12 })).toBe('12');
    expect(callbacks.label({ parsed: 13 })).toBe('13');
    expect(callbacks.label({})).toBe('0');
    expect(callbacks.label({ raw: 'bad' })).toBe('bad');
    expect(callbacks.label({ parsed: 'bad' })).toBe('');
  });
});
describe('createFunnelChartCenterLabelPlugin', () => {
  it('draws visible finite labels only for vertical charts', () => {
    const chart = makeChart();
    const draw = (
      options?: Parameters<typeof createFunnelChartCenterLabelPlugin>[0]['options'],
    ) => {
      const plugin = createFunnelChartCenterLabelPlugin(options ? { colors, options } : { colors });
      return plugin.afterDatasetsDraw as unknown as (chart: unknown) => void;
    };
    draw({ indexAxis: 'x' })(chart);
    expect(chart.ctx.save).not.toHaveBeenCalled();
    draw()({ ...chart, data: { labels: ['A'], datasets: [{ data: [10, 20, 'bad', 30] }] } });
    expect(chart.ctx.fillText).toHaveBeenCalledWith('33%', 50, 12);
    expect(chart.ctx.fillText).toHaveBeenCalledWith('A', 50, 29);
    expect(chart.ctx.fillText).toHaveBeenCalledWith('', 50, 89);
    expect(chart.ctx.fillText).toHaveBeenCalledTimes(4);
    draw({ boldLabels: false })({ ...chart, data: { datasets: [] } });
    expect(chart.ctx.restore).toHaveBeenCalledTimes(2);
  });
});

describe('funnelCrosshair plugin', () => {
  it('skips disabled or inactive charts and draws both orientations', () => {
    const plugin = Chart.registry.getPlugin('funnelCrosshair');
    const draw = plugin.afterDatasetsDraw as unknown as (chart: unknown) => void;
    const chart = makeChart();
    draw({ ...chart, options: {}, getActiveElements: () => [] });
    draw({
      ...chart,
      options: { plugins: { funnelCrosshair: { enabled: true } } },
      getActiveElements: () => [],
    });
    expect(chart.ctx.save).not.toHaveBeenCalled();
    draw({
      ...chart,
      options: { plugins: { funnelCrosshair: { enabled: true } } },
      getActiveElements: () => [{ element: { x: 20, y: 30 } }],
    });
    expect(chart.ctx.moveTo).toHaveBeenCalledWith(0, 30);
    expect(chart.ctx.moveTo).toHaveBeenCalledWith(50, 0);
    draw({
      ...chart,
      options: {
        plugins: {
          funnelCrosshair: {
            enabled: true,
            horizontal: true,
            color: 'red',
            width: 2,
            dash: [1, 2],
          },
        },
      },
      getActiveElements: () => [{ element: { x: 20, y: 30 } }],
    });
    expect(chart.ctx.moveTo).toHaveBeenCalledWith(0, 50);
    expect(chart.ctx.moveTo).toHaveBeenCalledWith(20, 0);
    expect(chart.ctx.setLineDash).toHaveBeenCalledWith([1, 2]);
    expect(chart.ctx.stroke).toHaveBeenCalledTimes(4);
  });
});
