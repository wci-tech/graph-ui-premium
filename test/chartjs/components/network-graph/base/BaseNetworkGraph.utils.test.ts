import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveNetworkGraphColors,
  createNetworkGraphData,
  createNetworkGraphOptions,
  createNetworkGraphCrosshairPlugin,
} from '@/components/chartjs/components/network-graph/base/BaseNetworkGraph.utils';
import type { NetworkGraphData } from '@/components/chartjs/components/network-graph/NetworkGraph.types';
const data: NetworkGraphData = {
  nodes: [
    { id: 1, label: 'A' },
    { id: 2, label: 'B', size: 20, color: '#abc' },
  ],
  edges: [
    { from: 1, to: 2 },
    { from: 2, to: 1, color: '#def' },
    { from: 3, to: 1 },
  ],
};
const element = document.createElement('div');
const setup = () => {
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
  return resolveNetworkGraphColors(element);
};
describe('NetworkGraph utilities', () => {
  it('requires theme tokens', () => {
    expect(() => resolveNetworkGraphColors(document.createElement('div'))).toThrow();
  });
  it('resolves defaults, overrides, nested variables and fallbacks', () => {
    element.style.setProperty('--nested', 'var(--missing, red)');

    const colors = setup();

    expect(
      resolveNetworkGraphColors(element, {
        ...colors,
        series: [' var(--nested) ', 'blue'],
      }).series,
    ).toEqual(['red', 'blue']);

    expect(resolveNetworkGraphColors(element, { series: [] })).toEqual(colors);

    expect(() =>
      resolveNetworkGraphColors(element, {
        series: ['var(--absent)'],
      }),
    ).toThrow();
  });
  it('handles a missing regex capture', () => {
    const colors = setup();
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      return String(this) === 'var(--custom)'
        ? ['var(--custom)']
        : (Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null);
    });
    try {
      expect(
        resolveNetworkGraphColors(element, { ...colors, series: ['var(--custom)'] }).series,
      ).toEqual(['var(--custom)']);
    } finally {
      spy.mockRestore();
    }
  });
  it('maps nodes and valid edges', () => {
    const colors = setup();
    const result = createNetworkGraphData({ element, data, colors });
    expect(result.labels).toEqual(['A', 'B']);
    expect(result.datasets?.[0]).toMatchObject({
      label: 'Network',
      edges: [
        { source: 0, target: 1 },
        { source: 1, target: 0 },
      ],
    });
    expect(
      createNetworkGraphData({
        element,
        data: { ...data, label: 'Custom' },
        colors: { ...colors, series: [] },
        options: {
          nodeRadius: 4,
          nodeHoverRadius: 8,
          elements: {
            point: { radius: 5, hoverRadius: 7, backgroundColor: 'red', borderColor: 'blue' },
            edgeLine: { borderColor: 'green' },
          },
        },
      }).datasets?.[0],
    ).toMatchObject({ label: 'Custom' });
    expect(
      createNetworkGraphData({ element, data: { nodes: [], edges: [] }, colors }).labels,
    ).toEqual([]);
  });
  it('merges options and callbacks', () => {
    const colors = setup();
    const result = createNetworkGraphOptions({ element, colors });
    const plugins = result['plugins'] as unknown as {
      tooltip: { callbacks: { title: () => string; label: (x: unknown) => string } };
      datalabels: { formatter: (x: unknown) => string };
    };
    expect(plugins.tooltip.callbacks.title()).toBe('');
    expect(plugins.tooltip.callbacks.label({ raw: { label: 'A' } })).toBe('A');
    expect(plugins.tooltip.callbacks.label({ raw: { label: 1 } })).toBe('');
    expect(plugins.tooltip.callbacks.label({})).toBe('');
    expect(plugins.datalabels.formatter({ label: 'A' })).toBe('A');
    expect(plugins.datalabels.formatter(null)).toBe('');
    expect(plugins.datalabels.formatter({ label: 1 })).toBe('');
    expect(
      createNetworkGraphOptions({
        element,
        colors,
        options: {
          crosshair: true,
          events: [],
          plugins: { legend: false, tooltip: false, datalabels: false },
        },
      }),
    ).toMatchObject({
      plugins: {
        networkCrosshair: { enabled: false },
        legend: false,
        tooltip: false,
        datalabels: false,
      },
    });
    expect(
      createNetworkGraphOptions({
        element,
        colors,
        options: {
          crosshair: true,
          boldLabels: true,
          showLegend: true,
          chartBackground: 'red',
          layout: { padding: 10 },
          nodeRadius: 4,
          nodeHoverRadius: 8,
          edgeWidth: 2,
          linkDistance: 30,
          manyBodyStrength: -20,
          simulationIterations: 10,
        },
      }),
    ).toMatchObject({
      chartBackground: 'red',
      layout: { padding: 10 },
      plugins: { networkCrosshair: { enabled: true } },
    });
  });
  it('draws and clears crosshair', () => {
    const plugin = createNetworkGraphCrosshairPlugin();
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      setLineDash: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    };
    const chart = {
      ctx,
      chartArea: { left: 0, right: 100, top: 0, bottom: 100 },
    } as unknown as Parameters<NonNullable<typeof plugin.afterDatasetsDraw>>[0];
    const draw = (options: Record<string, unknown>) =>
      plugin.afterDatasetsDraw?.(chart, {}, options, false);
    const event = (
      x: number | null,
      y: number | null,
      type = 'mousemove',
      inChartArea = true,
      enabled = true,
    ) => {
      const args = { event: { x, y, type }, inChartArea, changed: false } as unknown as Parameters<
        NonNullable<typeof plugin.afterEvent>
      >[1];
      plugin.afterEvent?.(chart, args, { enabled });
      return args.changed;
    };
    draw({ enabled: true });
    expect(event(20, 30)).toBe(true);
    expect(event(20, 30)).toBe(false);
    draw({ enabled: true });
    expect(ctx.stroke).toHaveBeenCalledTimes(2);
    draw({
      enabled: true,
      color: 'red',
      width: 2,
      dash: [2],
      showHorizontal: false,
      showVertical: false,
    });
    draw({ enabled: false });
    for (const [x, y] of [
      [-1, 20],
      [101, 20],
      [20, -1],
      [20, 101],
    ] as const) {
      event(x, y);
      draw({ enabled: true });
    }
    event(20, 30);
    event(20, 30, 'mouseout');
    event(null, 30);
    event(20, null);
    event(20, 30, 'mousemove', false);
    event(20, 30, 'mousemove', true, false);
    plugin.afterDestroy?.(chart, {}, {});
  });
});
