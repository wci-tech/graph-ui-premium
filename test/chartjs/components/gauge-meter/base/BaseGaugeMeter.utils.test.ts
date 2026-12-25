import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveGaugeMeterColors,
  createGaugeMeterData,
  createGaugeMeterOptions,
  createGaugeMeterPlugins,
  getGaugeMeterTotal,
  resolveGaugeMeterRange,
  resolveGaugeMeterValue,
} from '@/components/chartjs/components/gauge-meter/base/BaseGaugeMeter.utils';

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
  needle: '#111111',
  label: '#222222',
  score: '#333333',
  scoreLabel: '#777777',
  axisLine: '#888888',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};
const colors = resolveGaugeMeterColors(root(), overrides);

describe('resolveGaugeMeterColors', () => {
  it('reads defaults and handles empty and missing palettes', () => {
    const expected = {
      series: CHART_COLOR_VARIABLES.map(() => '#123456'),
      needle: '#123456',
      label: '#123456',
      score: '#123456',
      scoreLabel: '#123456',
      axisLine: '#123456',
      tooltipBackground: '#123456',
      tooltipText: '#123456',
      tooltipBorder: '#123456',
    };
    expect(resolveGaugeMeterColors(root())).toEqual(expected);
    expect(resolveGaugeMeterColors(root(), {})).toEqual(expected);
    expect(resolveGaugeMeterColors(root(), { series: [] })).toEqual(expected);
  });
  it('resolves custom tokens and fallback colors', () => {
    expect(colors).toEqual({ ...overrides, series: ['#abcdef', '#ffffff'] });
    expect(resolveGaugeMeterColors(root(), { series: ['var(--nested)'] }).series).toEqual([
      '#abcdef',
    ]);
  });
  it('rejects missing variables', () => {
    expect(() => resolveGaugeMeterColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
    expect(() => resolveGaugeMeterColors(root(), { series: ['var(--missing)'] })).toThrow();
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
      expect(resolveGaugeMeterColors(element, { series: [color] }).series).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('gauge values and ranges', () => {
  it('totals finite nonnegative segments and ignores invalid widths', () => {
    expect(getGaugeMeterTotal([20, -10, NaN, Infinity, 30])).toBe(50);
    expect(getGaugeMeterTotal([])).toBe(0);
  });
  it('resolves default, custom, zero, inverted and overflowing ranges', () => {
    expect(resolveGaugeMeterRange([20, 30])).toEqual({ min: 0, max: 50 });
    expect(resolveGaugeMeterRange([])).toEqual({ min: 0, max: 100 });
    expect(resolveGaugeMeterRange([20], 10, 100)).toEqual({ min: 10, max: 100 });
    expect(resolveGaugeMeterRange([20], 10, 5)).toEqual({ min: 10, max: 30 });
    expect(resolveGaugeMeterRange([Number.MAX_VALUE, Number.MAX_VALUE], NaN, Infinity)).toEqual({
      min: 0,
      max: 100,
    });
  });
  it('preserves zero, falls back to data or minimum and clamps values', () => {
    expect(resolveGaugeMeterValue([20, 30])).toBe(20);
    expect(resolveGaugeMeterValue([20, 30], 0)).toBe(0);
    expect(resolveGaugeMeterValue([], undefined, 100, 10)).toBe(10);
    expect(resolveGaugeMeterValue([20], NaN, 100, 10)).toBe(10);
    expect(resolveGaugeMeterValue([20], 1000, 100, 10)).toBe(100);
    expect(resolveGaugeMeterValue([20], -1, 100, 10)).toBe(10);
  });
});

describe('createGaugeMeterData', () => {
  it('normalizes data, cycles colors, and uses a neutral empty track', () => {
    expect(
      createGaugeMeterData({ labels: ['A', 'B', 'C', 'D'], data: [20, -1, NaN, 30], colors })
        .datasets?.[0],
    ).toMatchObject({
      label: 'Gauge',
      data: [20, 0, 0, 30],
      backgroundColor: ['#abcdef', '#ffffff', '#abcdef', '#ffffff'],
    });
    expect(createGaugeMeterData({ labels: [], data: [], colors })).toMatchObject({
      labels: [''],
      datasets: [{ data: [1], backgroundColor: ['#888888'] }],
    });
  });
});
describe('createGaugeMeterOptions', () => {
  const input = { colors, value: 25, label: 'Score' };
  it('creates defaults and tooltip callbacks', () => {
    const result = createGaugeMeterOptions(input);
    expect(result).toMatchObject({
      height: 'calc(var(--gauge-meter-height, 360px) - 80px)',
      rotation: -90,
      circumference: 180,
      radius: '90%',
      cutout: '86%',
    });
    const callbacks = (
      result['plugins'] as unknown as {
        tooltip: { callbacks: { title: () => string; label: () => string } };
      }
    ).tooltip.callbacks;
    expect(callbacks.title()).toBe('');
    expect(callbacks.label()).toBe('Score: 25');
  });
  it.each([
    [0, 90, 270],
    [0, 0, 360],
    [720, 0, 360],
    [NaN, NaN, 180],
  ])('resolves angles %s to %s', (startAngle, endAngle, circumference) => {
    expect(createGaugeMeterOptions({ ...input, options: { startAngle, endAngle } })).toMatchObject({
      circumference,
    });
  });
  it('merges renderer options, custom radius, unit and height', () => {
    const result = createGaugeMeterOptions({
      ...input,
      options: {
        height: 100,
        radius: 75,
        cutout: 70,
        unit: '%',
        plugins: { tooltip: false, legend: { display: true } },
        layout: { padding: 4 },
      } as unknown as NonNullable<Parameters<typeof createGaugeMeterOptions>[0]['options']>,
    });
    expect(result).toMatchObject({
      height: 120,
      radius: 75,
      cutout: 70,
      layout: { padding: 4 },
      plugins: { tooltip: { enabled: false }, legend: { display: true } },
    });
    const callbacks = (
      result['plugins'] as unknown as { tooltip: { callbacks: { label: () => string } } }
    ).tooltip.callbacks;
    expect(callbacks.label()).toBe('Score: 25%');
    expect(
      createGaugeMeterOptions({
        ...input,
        options: { radius: '80%', height: 400 } as unknown as NonNullable<
          Parameters<typeof createGaugeMeterOptions>[0]['options']
        >,
      }),
    ).toMatchObject({ radius: '80%', height: 320 });
  });
});
type PluginConfig = NonNullable<ReturnType<Parameters<typeof createGaugeMeterPlugins>[0]>>;
const makeChart = (
  arcs: unknown[] = [{ x: 100, y: 100, outerRadius: 80, innerRadius: 60, circumference: Math.PI }],
) => {
  const canvas = document.createElement('canvas');
  canvas.style.setProperty('--custom', '#abcdef');
  return {
    canvas,
    getDatasetMeta: () => ({ data: arcs }),
    ctx: {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      arc: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn(() => ({ width: 12 })),
    },
  };
};
describe('createGaugeMeterPlugins', () => {
  it('skips missing configurations, invalid arcs, and disabled labels', () => {
    let config: PluginConfig | undefined;
    const plugins = createGaugeMeterPlugins(() => config);
    const chart = makeChart();
    const run = (target: unknown) => {
      (plugins[0]?.afterDatasetsDraw as unknown as (chart: unknown) => void)(target);
      (plugins[1]?.afterDraw as unknown as (chart: unknown) => void)(target);
      (plugins[2]?.afterDraw as unknown as (chart: unknown) => void)(target);
    };
    run(chart);
    expect(chart.ctx.save).not.toHaveBeenCalled();
    config = { colors, data: [50, 50], value: 25, options: { showSegmentLabels: true } };
    const empty = makeChart([]);
    run(empty);
    expect(empty.ctx.save).not.toHaveBeenCalled();
    const flat = makeChart([{ outerRadius: 0 }]);
    run(flat);
    expect(flat.ctx.save).not.toHaveBeenCalled();
    config = { ...config, options: { showBoundaryLabels: false, showSegmentLabels: false } };
    run(chart);
    expect(chart.ctx.fill).toHaveBeenCalledTimes(2);
    expect(chart.ctx.stroke).not.toHaveBeenCalled();
    expect(chart.ctx.fillText).not.toHaveBeenCalled();
  });
  it('draws needle, scale ticks and cumulative segment labels from current configuration', () => {
    let config: PluginConfig = {
      colors,
      value: 25,
      data: [25, 0, NaN, 25, 50],
      options: { showSegmentLabels: true, splitNumber: 4 },
    };
    const plugins = createGaugeMeterPlugins(() => config);
    const needle = plugins[0]?.afterDatasetsDraw as unknown as (chart: unknown) => void;
    const scale = plugins[1]?.afterDraw as unknown as (chart: unknown) => void;
    const segments = plugins[2]?.afterDraw as unknown as (chart: unknown) => void;
    const chart = makeChart();
    needle(chart);
    expect(chart.ctx.translate).toHaveBeenCalledWith(100, 100);
    expect(chart.ctx.rotate).toHaveBeenCalledWith(-Math.PI * 0.75);
    expect(chart.ctx.lineTo).toHaveBeenCalledWith(80 * 0.58, 0);
    scale(chart);
    expect(chart.ctx.stroke).toHaveBeenCalledTimes(17);
    expect(chart.ctx.fillText).toHaveBeenCalledWith('0', expect.any(Number), expect.any(Number));
    expect(chart.ctx.fillText).toHaveBeenCalledWith('100', expect.any(Number), expect.any(Number));
    chart.ctx.fillText.mockClear();
    segments(chart);
    expect(chart.ctx.fillText.mock.calls.map((call) => call[0])).toEqual(['25', '50']);

    config = {
      ...config,
      value: 200,
      options: {
        pointerLength: '120%',
        pointerWidth: -2,
        splitNumber: NaN,
        startAngle: 0,
        endAngle: 0,
        boundaryLabelColor: 'var(--custom)',
        segmentLabelColor: 'var(--custom)',
        showSegmentLabels: true,
      },
    };
    const full = makeChart([
      { x: 100, y: 100, outerRadius: 80, innerRadius: 10 },
      { circumference: Math.PI * 2 },
    ]);
    needle(full);
    expect(full.ctx.lineTo).toHaveBeenCalledWith(80, 0);
    scale(full);
    expect(full.ctx.stroke).toHaveBeenCalledTimes(40);
    segments(full);
    expect(full.ctx.fillText).toHaveBeenCalled();
    config = {
      ...config,
      value: -10,
      options: { showBoundaryLabels: false, showSegmentLabels: true, pointerLength: '-20%' },
      data: [25, 25, 0],
    };
    needle(chart);
    segments(chart);
    config = { ...config, data: [] };
    const blank = makeChart();
    segments(blank);
    expect(blank.ctx.save).not.toHaveBeenCalled();
    config = { colors, data: [100], value: 50 };
    scale(makeChart());
    segments(makeChart());
  });
});
