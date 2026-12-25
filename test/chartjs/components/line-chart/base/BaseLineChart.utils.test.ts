import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveLineChartColors,
  createLineChartData,
  createLineChartOptions,
} from '@/components/chartjs/components/line-chart/base/BaseLineChart.utils';
const root = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)])
    element.style.setProperty(key, '#123456');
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
describe('resolveLineChartColors', () => {
  it('resolves defaults and empty palette', () => {
    expect(resolveLineChartColors(root()).axisText).toBe('#123456');
    expect(resolveLineChartColors(root(), { series: [] }).series).toHaveLength(
      CHART_COLOR_VARIABLES.length,
    );
    expect(resolveLineChartColors(root(), {}).axisText).toBe('#123456');
  });
  it('resolves custom colors', () => {
    expect(resolveLineChartColors(root(), overrides)).toEqual({
      ...overrides,
      series: ['#abcdef', '#ffffff'],
    });
  });
  it('rejects missing tokens', () => {
    expect(() => resolveLineChartColors(document.createElement('div'))).toThrow(/Missing required/);
  });
  it('rejects missing variables', () => {
    expect(() => resolveLineChartColors(root(), { series: ['var(--missing)'] })).toThrow(
      /Unable to resolve/,
    );
  });
  it('handles missing regex capture', () => {
    const element = root();
    const color = 'var(--custom)';
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      return String(this) === color && pattern instanceof RegExp
        ? [color]
        : (Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null);
    });
    try {
      expect(
        resolveLineChartColors(element, { ...overrides, series: [`  ${color}  `] }).series,
      ).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});
describe('createLineChartData', () => {
  it.each(['solid', 'smooth', 'dashed', 'dotted', 'stepped'] as const)(
    'creates %s datasets',
    (appearance) => {
      const element = root();
      const colors = resolveLineChartColors(element);
      const result = createLineChartData({
        labels: ['Jan'],
        data: [
          { label: 'A', data: [1] },
          {
            label: 'B',
            data: [2],
            color: 'var(--custom)',
            pointColor: '#fff',
            appearance: 'dashed',
            tension: 0.2,
            borderWidth: 5,
            pointRadius: 2,
            pointHoverRadius: 3,
          },
        ],
        colors,
        rootElement: element,
        appearance,
      });
      expect(result.datasets?.[0]).toMatchObject({ borderColor: '#123456', fill: false });
      expect(result.datasets?.[1]).toMatchObject({
        borderColor: '#abcdef',
        pointBackgroundColor: '#fff',
        tension: 0.2,
        borderWidth: 5,
        pointRadius: 2,
        pointHoverRadius: 3,
      });
    },
  );
  it('rejects empty palette', () => {
    const element = root();
    expect(() =>
      createLineChartData({
        labels: ['Jan'],
        data: [{ label: 'A', data: [1] }],
        colors: { ...resolveLineChartColors(element), series: [] },
        rootElement: element,
        appearance: 'solid',
      }),
    ).toThrow(/series color/);
  });
});
describe('createLineChartOptions', () => {
  const colors = resolveLineChartColors(root());
  it('creates defaults', () => {
    expect(createLineChartOptions({ colors })).toMatchObject({
      interaction: { mode: 'nearest' },
      plugins: { legend: { display: false }, crosshair: { enabled: false } },
    });
  });
  it('merges overrides', () => {
    expect(
      createLineChartOptions({
        colors,
        options: {
          height: 400,
          crosshair: true,
          boldLabels: true,
          boldLegends: true,
          showLegend: true,
          fontSize: { x: 12, y: 14 },
          layout: { padding: 10 },
          plugins: {
            lineCrosshair: {
              color: '#fff',
              width: 2,
              dash: [1, 2],
              showHorizontal: false,
              showVertical: false,
            },
          },
        },
      }),
    ).toMatchObject({
      height: 400,
      layout: { padding: 10 },
      interaction: { mode: 'index' },
      plugins: {
        crosshair: { enabled: true, color: '#fff', lineWidth: 2 },
        legend: { display: true },
      },
    });
  });
  it('disables native plugins', () => {
    expect(
      createLineChartOptions({
        colors,
        options: { plugins: { legend: false, tooltip: false, datalabels: false } },
      }),
    ).toMatchObject({
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
        datalabels: { display: false },
      },
    });
  });
  it('preserves native legend and padding', () => {
    expect(
      createLineChartOptions({
        colors,
        options: { layout: { padding: { top: 5 } }, plugins: { legend: { display: true } } },
      }),
    ).toMatchObject({ layout: { padding: { top: 5 } }, plugins: { legend: { display: true } } });
  });
});
