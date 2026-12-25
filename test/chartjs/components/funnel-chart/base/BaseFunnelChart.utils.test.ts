import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { FUNNEL_CHART_CONFIG } from '@/components/chartjs/components/funnel-chart/base/BaseFunnelChart.constants';
import {
  resolveFunnelChartColors,
  createFunnelChartData,
  createFunnelChartOptions,
  createFunnelChartCenterLabelPlugin,
  funnelCrosshairPlugin,
} from '@/components/chartjs/components/funnel-chart/base/BaseFunnelChart.utils';

type Options = NonNullable<Parameters<typeof createFunnelChartOptions>[0]['options']>;
type Plugin = ReturnType<typeof createFunnelChartCenterLabelPlugin>;
type PluginChart = Parameters<NonNullable<Plugin['afterDatasetsDraw']>>[0];

type NativeCallbacks = {
  legend: {
    onClick: (event: unknown, item: { index?: number }, legend: unknown) => void;
    labels: {
      generateLabels: (chart: unknown) => unknown[];
    };
  };
  tooltip: {
    callbacks: {
      title: (items: unknown[]) => string;
      label: (context: unknown) => string;
    };
  };
  datalabels: {
    formatter: (value: unknown, context: unknown) => string;
    color: (context: unknown) => string;
  };
};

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
  series: ['var(--nested)', 'var(--missing, #ffffff)'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};

const colors = () => resolveFunnelChartColors(root(), overrides);
const resolveLabelColor = () => 'white';
const labels = ['A', 'B', 'C'];
const data = [100, 50, 25];

const createOptions = (options?: Options) =>
  createFunnelChartOptions({
    rootElement: root(),
    colors: colors(),
    resolveLabelColor,
    ...(options !== undefined ? { options } : {}),
  });

const getCallbacks = (options?: Options) =>
  createOptions(options)['plugins'] as unknown as NativeCallbacks;

const createContext = () => ({
  save: vi.fn(),
  restore: vi.fn(),
  setLineDash: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  fillText: vi.fn(),
  strokeStyle: '',
  fillStyle: '',
  lineWidth: 0,
  font: '',
  textAlign: '',
  textBaseline: '',
});

const draw = (plugin: Plugin, chart: unknown) =>
  plugin.afterDatasetsDraw?.(chart as PluginChart, {}, {}, false);

const createCenterLabelChart = () => {
  const ctx = createContext();
  const getProps = vi.fn(() => ({ x: 20, y: 30, base: 10 }));
  const dataset = { data: [10], backgroundColor: ['red'] };

  const chart = {
    ctx,
    data: {
      labels: ['A'],
      datasets: [dataset],
    },
    getDatasetMeta: vi.fn(() => ({
      data: [{ getProps }],
    })),
    isDatasetVisible: vi.fn(() => true),
    getDataVisibility: vi.fn(() => true),
  };

  return { chart, ctx, dataset, getProps };
};

describe('resolveFunnelChartColors', () => {
  it('uses default colors and empty palette fallback', () => {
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
    expect(resolveFunnelChartColors(root(), { series: [] })).toEqual(expected);
    expect(resolveFunnelChartColors(root(), {})).toEqual(expected);
  });

  it('resolves nested variables and fallback colors', () => {
    expect(colors()).toEqual({
      ...overrides,
      series: ['#abcdef', '#ffffff'],
    });

    expect(
      resolveFunnelChartColors(root(), {
        series: [' var(--nested) '],
      }).series,
    ).toEqual(['#abcdef']);
  });

  it('rejects missing tokens and unresolved colors', () => {
    expect(() => resolveFunnelChartColors(document.createElement('div'))).toThrow(
      /Missing required CSS variable/,
    );

    expect(() =>
      resolveFunnelChartColors(root(), {
        series: ['var(--missing)'],
      }),
    ).toThrow(/Unable to resolve/);
  });

  it('returns normalized color for a missing regex capture', () => {
    const element = root();
    const color = 'var(--custom)';
    const original = String.prototype.match;

    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) return [color];

      return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
    });

    try {
      expect(
        resolveFunnelChartColors(element, {
          ...overrides,
          series: [`  ${color}  `],
        }).series,
      ).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('createFunnelChartData', () => {
  it('creates a default dataset and cycles colors', () => {
    const result = createFunnelChartData({
      rootElement: root(),
      colors: colors(),
      labels,
      data,
    });

    expect(result.labels).toEqual(labels);
    expect(result.labels).not.toBe(labels);

    expect(result.datasets?.[0]).toMatchObject({
      label: FUNNEL_CHART_CONFIG.name,
      data,
      backgroundColor: ['#abcdef', '#ffffff', '#abcdef'],
      borderColor: ['#222222', '#222222', '#222222'],
      borderWidth: FUNNEL_CHART_CONFIG.borderWidth,
      hoverOffset: FUNNEL_CHART_CONFIG.hoverOffset,
      align: 'center',
    });

    expect(result.datasets?.[0]?.data).not.toBe(data);
  });

  it('resolves explicit dataset labels and colors', () => {
    expect(
      createFunnelChartData({
        rootElement: root(),
        colors: colors(),
        labels,
        data,
        label: 'Sales',
        color: 'var(--custom)',
        options: { funnelAlign: 'left' },
      }).datasets?.[0],
    ).toMatchObject({
      label: 'Sales',
      backgroundColor: ['#abcdef', '#abcdef', '#abcdef'],
      align: 'left',
    });
  });

  it('prioritizes explicit alignment over legacy alignment', () => {
    expect(
      createFunnelChartData({
        rootElement: root(),
        colors: colors(),
        labels,
        data,
        options: {
          align: 'right',
          funnelAlign: 'left',
        },
      }).datasets?.[0],
    ).toMatchObject({
      align: 'right',
    });
  });

  it('rejects empty and invalid palette entries', () => {
    const args = { rootElement: root(), labels, data };

    expect(() =>
      createFunnelChartData({
        ...args,
        colors: { ...colors(), series: [] },
      }),
    ).toThrow(/At least one series color/);

    expect(() =>
      createFunnelChartData({
        ...args,
        colors: { ...colors(), series: [''] },
      }),
    ).toThrow(/At least one series color/);
  });

  it('allows an empty palette with an explicit color', () => {
    expect(
      createFunnelChartData({
        rootElement: root(),
        colors: { ...colors(), series: [] },
        labels,
        data,
        color: 'red',
      }).datasets?.[0],
    ).toMatchObject({
      backgroundColor: ['red', 'red', 'red'],
    });
  });

  it('supports empty chart data', () => {
    expect(
      createFunnelChartData({
        rootElement: root(),
        colors: colors(),
        labels: [],
        data: [],
      }),
    ).toMatchObject({
      labels: [],
      datasets: [
        {
          data: [],
          backgroundColor: [],
          borderColor: [],
        },
      ],
    });
  });
});

describe('createFunnelChartOptions', () => {
  it('creates default vertical options', () => {
    expect(createOptions()).toMatchObject({
      height: `var(--funnel-chart-height, ${FUNNEL_CHART_CONFIG.defaultHeight})`,
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: FUNNEL_CHART_CONFIG.animationDuration,
        easing: 'easeOutCubic',
      },
      interaction: {
        mode: 'nearest',
        intersect: true,
        axis: 'xy',
      },
      scales: {
        x: { display: false },
        y: { display: false },
      },
      plugins: {
        funnelCrosshair: {
          enabled: false,
          horizontal: false,
        },
        legend: {
          display: true,
          position: 'bottom',
          labels: {
            font: { weight: 'normal' },
          },
        },
        tooltip: { enabled: true },
        datalabels: {
          display: false,
          anchor: 'start',
          font: { weight: 'normal' },
        },
      },
    });
  });

  it('supports horizontal options and custom styling', () => {
    expect(
      createOptions({
        horizontal: true,
        crosshair: true,
        showLegend: false,
        boldLabels: true,
        boldLegends: true,
        chartBackground: 'var(--custom)',
        height: 400,
        layout: { padding: 4 },
      }),
    ).toMatchObject({
      indexAxis: 'x',
      height: 400,
      chartBackground: '#abcdef',
      layout: { padding: 4 },
      plugins: {
        funnelCrosshair: {
          enabled: true,
          horizontal: true,
        },
        legend: {
          display: false,
          labels: {
            font: { weight: 'bold' },
          },
        },
        datalabels: {
          display: true,
          font: { weight: 'bold' },
        },
      },
    });
  });

  it('supports native index axis and explicit horizontal precedence', () => {
    expect(createOptions({ indexAxis: 'x' })).toHaveProperty('indexAxis', 'x');

    expect(
      createOptions({
        indexAxis: 'x',
        horizontal: false,
      }),
    ).toHaveProperty('indexAxis', 'y');

    expect(
      createOptions({
        indexAxis: 'y',
        horizontal: true,
      }),
    ).toHaveProperty('indexAxis', 'x');
  });

  it('merges native animation, layout, interaction and scale options', () => {
    expect(
      createOptions({
        animation: {
          duration: 500,
          easing: 'linear',
        },
        layout: {
          padding: { top: 20 },
        },
        interaction: {
          intersect: false,
        },
        scales: {
          x: {
            display: true,
            grid: { display: true },
            border: { display: true },
            ticks: { display: true },
          },
          y: {
            display: true,
            grid: { display: true },
            border: { display: true },
            ticks: { display: true },
          },
        },
      }),
    ).toMatchObject({
      animation: {
        duration: 500,
        easing: 'linear',
      },
      layout: {
        padding: { top: 20 },
      },
      interaction: {
        intersect: false,
      },
      scales: {
        x: {
          display: true,
          grid: { display: true },
          border: { display: true },
          ticks: { display: true },
        },
        y: {
          display: true,
          grid: { display: true },
          border: { display: true },
          ticks: { display: true },
        },
      },
    });
  });

  it('allows disabled animation and plugins', () => {
    expect(
      createOptions({
        animation: false,
        crosshair: true,
        plugins: {
          funnelCrosshair: false,
          legend: false,
          tooltip: false,
          datalabels: false,
        },
      } as unknown as Options),
    ).toMatchObject({
      animation: false,
      plugins: {
        funnelCrosshair: false,
        legend: { display: false },
        tooltip: { enabled: false },
        datalabels: false,
      },
    });
  });

  it.each([
    { events: [] },
    { plugins: { tooltip: false } },
    { plugins: { tooltip: { enabled: false } } },
  ])('disables crosshair for incompatible native options %j', (options) => {
    expect(
      createOptions({
        crosshair: true,
        ...options,
      } as Options),
    ).toMatchObject({
      plugins: {
        funnelCrosshair: { enabled: false },
      },
    });
  });

  it('keeps crosshair enabled with non-empty events and custom styling', () => {
    expect(
      createOptions({
        crosshair: true,
        events: ['mousemove'],
        plugins: {
          funnelCrosshair: {
            color: 'red',
            width: 3,
            dash: [2, 2],
          },
          tooltip: {
            enabled: true,
          },
        },
      }),
    ).toMatchObject({
      plugins: {
        funnelCrosshair: {
          enabled: true,
          color: 'red',
          width: 3,
          dash: [2, 2],
        },
      },
    });
  });

  it('supports native legend visibility and explicit precedence', () => {
    expect(
      createOptions({
        plugins: { legend: { display: false } },
      }),
    ).toMatchObject({
      plugins: { legend: { display: false } },
    });

    expect(
      createOptions({
        plugins: { legend: { display: true } },
      }),
    ).toMatchObject({
      plugins: { legend: { display: true } },
    });

    expect(
      createOptions({
        showLegend: false,
        plugins: { legend: { display: true } },
      }),
    ).toMatchObject({
      plugins: { legend: { display: false } },
    });

    expect(
      createOptions({
        showLegend: true,
        plugins: { legend: { display: false } },
      }),
    ).toMatchObject({
      plugins: { legend: { display: true } },
    });
  });

  it('supports native data labels and explicit visibility', () => {
    expect(
      createOptions({
        plugins: { datalabels: {} },
      }),
    ).toMatchObject({
      plugins: {
        datalabels: { display: true },
      },
    });

    expect(
      createOptions({
        horizontal: true,
        showDataLabels: false,
        align: 'right',
      }),
    ).toMatchObject({
      plugins: {
        datalabels: {
          display: false,
          anchor: 'center',
        },
      },
    });

    expect(
      createOptions({
        showDataLabels: true,
        funnelAlign: 'left',
        plugins: { datalabels: {} },
      }),
    ).toMatchObject({
      plugins: {
        datalabels: {
          display: true,
          anchor: 'center',
        },
      },
    });
  });

  it('supports native legend and data-label font overrides', () => {
    expect(
      createOptions({
        plugins: {
          legend: {
            labels: {
              font: { size: 12 },
            },
          },
          datalabels: {
            font: { size: 14 },
          },
        },
      }),
    ).toMatchObject({
      plugins: {
        legend: {
          labels: {
            font: { size: 12 },
          },
        },
        datalabels: {
          font: { size: 14 },
        },
      },
    });
  });

  it('executes legend click callbacks for valid indices only', () => {
    const plugins = getCallbacks();

    const chart = {
      toggleDataVisibility: vi.fn(),
      update: vi.fn(),
    };

    plugins.legend.onClick({}, { index: 1 }, { chart });

    expect(chart.toggleDataVisibility).toHaveBeenCalledWith(1);
    expect(chart.update).toHaveBeenCalledTimes(1);

    plugins.legend.onClick({}, {}, { chart });
    plugins.legend.onClick({}, { index: NaN }, { chart });
    plugins.legend.onClick({}, { index: Infinity }, { chart });

    expect(chart.toggleDataVisibility).toHaveBeenCalledTimes(1);
    expect(chart.update).toHaveBeenCalledTimes(1);
  });

  it('generates legend labels with visibility and color fallbacks', () => {
    const resolvedColors = colors();
    const plugins = getCallbacks();

    const chart = {
      data: {
        labels: ['A', 'B', null],
        datasets: [
          {
            data,
            backgroundColor: ['red', 'blue'],
          },
        ],
      },
      getDataVisibility: vi.fn((index: number) => index !== 1),
    };

    expect(plugins.legend.labels.generateLabels(chart)).toMatchObject([
      {
        text: 'A',
        fillStyle: 'red',
        fontColor: resolvedColors.axisText,
        hidden: false,
        index: 0,
      },
      {
        text: 'B',
        fillStyle: 'blue',
        hidden: true,
        index: 1,
      },
      {
        text: '',
        fillStyle: 'red',
        hidden: false,
        index: 2,
      },
    ]);

    expect(
      plugins.legend.labels.generateLabels({
        ...chart,
        data: {
          labels: ['A'],
          datasets: [{ backgroundColor: 'green' }],
        },
      }),
    ).toMatchObject([{ fillStyle: 'green' }]);

    expect(
      plugins.legend.labels.generateLabels({
        ...chart,
        data: {
          labels: ['A'],
          datasets: [{ backgroundColor: [] }],
        },
      }),
    ).toMatchObject([{ fillStyle: resolvedColors.series[0] }]);

    expect(
      plugins.legend.labels.generateLabels({
        ...chart,
        data: {
          labels: ['A'],
          datasets: [],
        },
      }),
    ).toMatchObject([{ fillStyle: resolvedColors.series[0] }]);

    expect(
      plugins.legend.labels.generateLabels({
        ...chart,
        data: { datasets: [] },
      }),
    ).toEqual([]);

    const customPlugins = getCallbacks({
      plugins: {
        legend: {
          labels: { color: 'purple' },
        },
      },
    });

    expect(customPlugins.legend.labels.generateLabels(chart)).toMatchObject([
      { fontColor: 'purple' },
      { fontColor: 'purple' },
      { fontColor: 'purple' },
    ]);
  });

  it('formats tooltip titles and values', () => {
    const callbacks = getCallbacks().tooltip.callbacks;

    expect(callbacks.title([{ label: 'Revenue' }])).toBe('Revenue');
    expect(callbacks.title([])).toBe('');
    expect(callbacks.title([{}])).toBe('');

    expect(
      callbacks.label({
        raw: 100,
        dataset: { label: 'Sales' },
      }),
    ).toBe('Sales: 100');

    expect(
      callbacks.label({
        raw: '100',
        dataset: { label: 'Sales' },
      }),
    ).toBe('Sales: 100');

    expect(
      callbacks.label({
        raw: 'invalid',
        dataset: { label: 'Sales' },
      }),
    ).toBe('Sales: invalid');

    expect(
      callbacks.label({
        raw: undefined,
        dataset: {},
      }),
    ).toBe(`${FUNNEL_CHART_CONFIG.name}: `);

    expect(
      callbacks.label({
        raw: Infinity,
        dataset: { label: 'Sales' },
      }),
    ).toBe('Sales: Infinity');
  });

  it.each([
    { value: 50, values: [100, 50, 25], expected: 'A\n50%' },
    { value: 0.5, values: [1, 0.5], expected: 'A\n50%' },
    { value: NaN, values: [100, 50], expected: 'A\n0%' },
    { value: Infinity, values: [100, 50], expected: 'A\n0%' },
    { value: 0, values: [0, 0], expected: 'A\n0%' },
    { value: 10, values: [], expected: 'A\n0%' },
    { value: 10, values: [-10, -20], expected: 'A\n0%' },
    { value: 50, values: [100, NaN, Infinity, 50], expected: 'A\n50%' },
  ])('formats data-label percentages for $value', ({ value, values, expected }) => {
    const plugins = getCallbacks();

    expect(
      plugins.datalabels.formatter(value, {
        chart: {
          data: {
            labels: ['A'],
            datasets: [{ data: values }],
          },
        },
        dataIndex: 0,
      }),
    ).toBe(expected);
  });

  it('formats data labels without labels or datasets', () => {
    const plugins = getCallbacks();

    expect(
      plugins.datalabels.formatter(10, {
        chart: {
          data: { datasets: [] },
        },
        dataIndex: 0,
      }),
    ).toBe('\n0%');
  });

  it('handles a non-finite maximum percentage value', () => {
    const plugins = getCallbacks();
    const originalMax = Math.max;

    const spy = vi.spyOn(Math, 'max').mockImplementation((...values) => {
      if (values.length === 2 && values[0] === 0 && values[1] === 100) {
        return Infinity;
      }

      return originalMax(...values);
    });

    try {
      expect(
        plugins.datalabels.formatter(50, {
          chart: {
            data: {
              labels: ['A'],
              datasets: [{ data: [100] }],
            },
          },
          dataIndex: 0,
        }),
      ).toBe('A\n0%');
    } finally {
      spy.mockRestore();
    }
  });

  it('resolves data-label colors from dataset fills and fallbacks', () => {
    const resolvedColors = colors();
    const resolveColor = vi.fn(() => 'white');

    const options = createFunnelChartOptions({
      rootElement: root(),
      colors: resolvedColors,
      resolveLabelColor: resolveColor,
    });

    const plugins = options['plugins'] as unknown as NativeCallbacks;

    expect(
      plugins.datalabels.color({
        dataset: { backgroundColor: ['red', 'blue'] },
        dataIndex: 1,
      }),
    ).toBe('white');

    expect(resolveColor).toHaveBeenLastCalledWith('blue');

    plugins.datalabels.color({
      dataset: { backgroundColor: 'green' },
      dataIndex: 0,
    });

    expect(resolveColor).toHaveBeenLastCalledWith('green');

    plugins.datalabels.color({
      dataset: { backgroundColor: [] },
      dataIndex: 0,
    });

    expect(resolveColor).toHaveBeenLastCalledWith(resolvedColors.series[0]);

    const emptyPaletteOptions = createFunnelChartOptions({
      rootElement: root(),
      colors: { ...resolvedColors, series: [] },
      resolveLabelColor: resolveColor,
    });

    const emptyPalettePlugins = emptyPaletteOptions['plugins'] as unknown as NativeCallbacks;

    emptyPalettePlugins.datalabels.color({
      dataset: {},
      dataIndex: 0,
    });

    expect(resolveColor).toHaveBeenLastCalledWith(resolvedColors.tooltipText);
  });
});

describe('funnelCrosshairPlugin', () => {
  const createChart = () => {
    const ctx = createContext();

    const getActiveElements = vi.fn<() => { element: { x: number; y: number } }[]>(() => [
      { element: { x: 10, y: 20 } },
    ]);

    const chart = {
      ctx,
      chartArea: {
        left: 0,
        right: 100,
        top: 0,
        bottom: 100,
      },
      options: {
        plugins: {
          funnelCrosshair: {
            enabled: false,
          },
        },
      },
      getActiveElements,
    };

    return { chart, ctx, getActiveElements };
  };

  it('does not draw when crosshair is disabled or missing', () => {
    const { chart, ctx } = createChart();

    draw(funnelCrosshairPlugin, chart);

    draw(funnelCrosshairPlugin, {
      ...chart,
      options: { plugins: {} },
    });

    draw(funnelCrosshairPlugin, {
      ...chart,
      options: { plugins: false },
    });

    expect(ctx.stroke).not.toHaveBeenCalled();
    expect(ctx.save).not.toHaveBeenCalled();
  });

  it('does not draw without an active element', () => {
    const { chart, ctx, getActiveElements } = createChart();

    chart.options.plugins.funnelCrosshair.enabled = true;
    getActiveElements.mockReturnValue([]);

    draw(funnelCrosshairPlugin, chart);

    expect(ctx.stroke).not.toHaveBeenCalled();
    expect(ctx.save).not.toHaveBeenCalled();
  });

  it('draws vertical crosshair with default styling', () => {
    const { chart, ctx } = createChart();

    chart.options.plugins.funnelCrosshair.enabled = true;

    draw(funnelCrosshairPlugin, chart);

    expect(ctx.strokeStyle).toBe('#000000');
    expect(ctx.lineWidth).toBe(FUNNEL_CHART_CONFIG.crosshairWidth);
    expect(ctx.setLineDash).toHaveBeenCalledWith(Array.from(FUNNEL_CHART_CONFIG.crosshairDash));

    expect(ctx.moveTo).toHaveBeenCalledWith(0, 20);
    expect(ctx.lineTo).toHaveBeenCalledWith(100, 20);
    expect(ctx.moveTo).toHaveBeenCalledWith(50, 0);
    expect(ctx.lineTo).toHaveBeenCalledWith(50, 100);

    expect(ctx.stroke).toHaveBeenCalledTimes(2);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });

  it('draws horizontal crosshair with custom styling', () => {
    const { chart, ctx } = createChart();

    draw(funnelCrosshairPlugin, {
      ...chart,
      options: {
        plugins: {
          funnelCrosshair: {
            enabled: true,
            horizontal: true,
            color: 'red',
            width: 3,
            dash: [2, 2],
          },
        },
      },
    });

    expect(ctx.strokeStyle).toBe('red');
    expect(ctx.lineWidth).toBe(3);
    expect(ctx.setLineDash).toHaveBeenCalledWith([2, 2]);

    expect(ctx.moveTo).toHaveBeenCalledWith(0, 50);
    expect(ctx.lineTo).toHaveBeenCalledWith(100, 50);
    expect(ctx.moveTo).toHaveBeenCalledWith(10, 0);
    expect(ctx.lineTo).toHaveBeenCalledWith(10, 100);

    expect(ctx.stroke).toHaveBeenCalledTimes(2);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });

  it('supports explicitly disabled horizontal orientation', () => {
    const { chart, ctx } = createChart();

    draw(funnelCrosshairPlugin, {
      ...chart,
      options: {
        plugins: {
          funnelCrosshair: {
            enabled: true,
            horizontal: false,
          },
        },
      },
    });

    expect(ctx.moveTo).toHaveBeenCalledWith(0, 20);
    expect(ctx.moveTo).toHaveBeenCalledWith(50, 0);
    expect(ctx.stroke).toHaveBeenCalledTimes(2);
  });
});

describe('createFunnelChartCenterLabelPlugin', () => {
  it.each([
    { horizontal: true },
    { indexAxis: 'x' },
    { showDataLabels: false },
    { plugins: { datalabels: false } },
    { plugins: { datalabels: {} } },
  ])('skips custom labels for native or disabled labels %j', (options) => {
    const { chart, ctx } = createCenterLabelChart();

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: colors(),
        resolveLabelColor,
        options: options as Options,
      }),
      chart,
    );

    expect(ctx.fillText).not.toHaveBeenCalled();
    expect(ctx.save).not.toHaveBeenCalled();
  });

  it('draws default vertical center labels', () => {
    const { chart, ctx, getProps } = createCenterLabelChart();
    const halfLineHeight = FUNNEL_CHART_CONFIG.labelLineHeight / 2;

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: colors(),
        resolveLabelColor,
      }),
      chart,
    );

    expect(getProps).toHaveBeenCalledWith(['x', 'y', 'base'], false);
    expect(ctx.textAlign).toBe('center');
    expect(ctx.textBaseline).toBe('middle');
    expect(ctx.font).toBe(`400 ${FUNNEL_CHART_CONFIG.labelFontSize}px sans-serif`);
    expect(ctx.fillStyle).toBe('white');

    expect(ctx.fillText).toHaveBeenCalledWith('A', 10, 30 - halfLineHeight);
    expect(ctx.fillText).toHaveBeenCalledWith('100%', 10, 30 + halfLineHeight);

    expect(ctx.fillText).toHaveBeenCalledTimes(2);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });

  it.each([
    { align: 'left', expectedX: 15 },
    { align: 'right', expectedX: 5 },
    { align: 'center', expectedX: 10 },
  ] as const)('supports $align alignment', ({ align, expectedX }) => {
    const { chart, ctx } = createCenterLabelChart();

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: colors(),
        resolveLabelColor,
        options: {
          align,
          boldLabels: true,
        },
      }),
      chart,
    );

    expect(ctx.font).toBe(`700 ${FUNNEL_CHART_CONFIG.labelFontSize}px sans-serif`);

    expect(ctx.fillText).toHaveBeenCalledWith('A', expectedX, expect.any(Number));
    expect(ctx.fillText).toHaveBeenCalledWith('100%', expectedX, expect.any(Number));
  });

  it('supports legacy alignment and explicit alignment precedence', () => {
    const { chart, ctx } = createCenterLabelChart();

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: colors(),
        resolveLabelColor,
        options: { funnelAlign: 'right' },
      }),
      chart,
    );

    expect(ctx.fillText).toHaveBeenCalledWith('A', 5, expect.any(Number));

    ctx.fillText.mockClear();

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: colors(),
        resolveLabelColor,
        options: {
          align: 'left',
          funnelAlign: 'right',
        },
      }),
      chart,
    );

    expect(ctx.fillText).toHaveBeenCalledWith('A', 15, expect.any(Number));
  });

  it('supports explicitly enabled center labels and normal font weight', () => {
    const { chart, ctx } = createCenterLabelChart();

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: colors(),
        resolveLabelColor,
        options: {
          horizontal: false,
          showDataLabels: true,
          boldLabels: false,
        },
      }),
      chart,
    );

    expect(ctx.font).toMatch(/^400 /);
    expect(ctx.fillText).toHaveBeenCalledTimes(2);
  });

  it('skips hidden datasets and hidden data points', () => {
    const { chart, ctx, getProps } = createCenterLabelChart();

    const plugin = createFunnelChartCenterLabelPlugin({
      colors: colors(),
      resolveLabelColor,
    });

    chart.isDatasetVisible.mockReturnValue(false);

    draw(plugin, chart);

    expect(ctx.save).not.toHaveBeenCalled();
    expect(ctx.fillText).not.toHaveBeenCalled();

    chart.isDatasetVisible.mockReturnValue(true);
    chart.getDataVisibility.mockReturnValue(false);

    draw(plugin, chart);

    expect(getProps).not.toHaveBeenCalled();
    expect(ctx.fillText).not.toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });

  it.each([NaN, Infinity, -Infinity])('skips non-finite data values %s', (value) => {
    const { chart, ctx, dataset, getProps } = createCenterLabelChart();

    dataset.data = [value];

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: colors(),
        resolveLabelColor,
      }),
      chart,
    );

    expect(getProps).not.toHaveBeenCalled();
    expect(ctx.fillText).not.toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });

  it.each([
    { x: NaN, y: 30, base: 10 },
    { x: 20, y: NaN, base: 10 },
    { x: 20, y: 30, base: NaN },
    { x: Infinity, y: 30, base: 10 },
    { x: 20, y: Infinity, base: 10 },
    { x: 20, y: 30, base: Infinity },
  ])('skips invalid element coordinates %j', (coordinates) => {
    const { chart, ctx, getProps } = createCenterLabelChart();
    const resolveColor = vi.fn(() => 'white');

    getProps.mockReturnValue(coordinates);

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: colors(),
        resolveLabelColor: resolveColor,
      }),
      chart,
    );

    expect(getProps).toHaveBeenCalledWith(['x', 'y', 'base'], false);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.fillText).not.toHaveBeenCalled();
    expect(resolveColor).not.toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });

  it('handles missing labels and dataset color fallbacks', () => {
    const { chart, ctx, dataset } = createCenterLabelChart();
    const resolvedColors = colors();
    const resolveColor = vi.fn(() => 'white');

    dataset.backgroundColor = [];

    const plugin = createFunnelChartCenterLabelPlugin({
      colors: resolvedColors,
      resolveLabelColor: resolveColor,
    });

    draw(plugin, {
      ...chart,
      data: {
        datasets: [dataset],
      },
    });

    expect(ctx.fillText).toHaveBeenCalledWith('', 10, expect.any(Number));
    expect(resolveColor).toHaveBeenLastCalledWith(resolvedColors.series[0]);

    draw(
      createFunnelChartCenterLabelPlugin({
        colors: { ...resolvedColors, series: [] },
        resolveLabelColor: resolveColor,
      }),
      chart,
    );

    expect(resolveColor).toHaveBeenLastCalledWith(resolvedColors.tooltipText);
  });

  it('handles missing datasets and missing data values', () => {
    const { chart, ctx, getProps } = createCenterLabelChart();

    const plugin = createFunnelChartCenterLabelPlugin({
      colors: colors(),
      resolveLabelColor,
    });

    draw(plugin, {
      ...chart,
      data: {
        labels: ['A'],
        datasets: [],
      },
    });

    draw(plugin, {
      ...chart,
      data: {
        labels: ['A'],
        datasets: [{ backgroundColor: 'red' }],
      },
    });

    draw(plugin, {
      ...chart,
      data: {
        labels: ['A'],
        datasets: [{ data: [], backgroundColor: 'red' }],
      },
    });

    expect(getProps).not.toHaveBeenCalled();
    expect(ctx.fillText).not.toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalledTimes(3);
  });
});
