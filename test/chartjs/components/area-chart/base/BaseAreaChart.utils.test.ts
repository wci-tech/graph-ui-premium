import type { ScriptableContext, TooltipItem } from 'chart.js';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  createAreaChartData,
  createAreaChartOptions,
  createAreaGradient,
  resolveAreaChartColors,
} from '@/components/chartjs/components/area-chart/base/BaseAreaChart.utils';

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

const labels = ['Jan'];
const data = [{ label: 'Sales', data: [12] }];

describe('resolveAreaChartColors', () => {
  it('reads default tokens', () => {
    expect(resolveAreaChartColors(root()).axisText).toBe('#123456');

    expect(resolveAreaChartColors(root(), { series: [] }).series).toHaveLength(
      CHART_COLOR_VARIABLES.length,
    );
  });

  it('resolves overrides and nested variables', () => {
    expect(resolveAreaChartColors(root(), overrides)).toEqual({
      ...overrides,
      series: ['#abcdef', '#ffffff'],
    });
  });

  it('rejects missing required tokens', () => {
    expect(() => resolveAreaChartColors(document.createElement('div'))).toThrow(/Missing required/);
  });

  it('rejects unresolved colors', () => {
    expect(() => resolveAreaChartColors(root(), { series: ['var(--missing)'] })).toThrow(
      /Unable to resolve/,
    );
  });

  it('returns the normalized color when the match has no variable name', () => {
    const element = root();
    const color = 'var(--custom)';
    const originalMatch = String.prototype.match;

    const matchSpy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) {
        return [color];
      }

      return Reflect.apply(originalMatch, this, [pattern]) as RegExpMatchArray | null;
    });

    try {
      const result = resolveAreaChartColors(element, {
        ...overrides,
        series: [`  ${color}  `],
      });

      expect(result.series).toEqual([color]);
    } finally {
      matchSpy.mockRestore();
    }
  });
});

describe('AreaChart data', () => {
  it('builds defaults and cycles colors', () => {
    const element = root();

    const colors = resolveAreaChartColors(element, {
      series: ['#123456'],
    });

    const result = createAreaChartData({
      labels,
      data: [...data, ...data],
      colors,
      rootElement: element,
      appearance: 'smooth',
    });

    expect(result.datasets).toHaveLength(2);

    expect(result.datasets?.[1]).toMatchObject({
      borderColor: '#123456',
      tension: 0.4,
      pointRadius: 6,
    });

    const callback = result.datasets?.[0]?.backgroundColor as (
      context: ScriptableContext<'line'>,
    ) => unknown;

    expect(callback({ chart: {} } as ScriptableContext<'line'>)).toBe('#123456');
  });

  it('supports basic and explicit overrides', () => {
    const element = root();
    const colors = resolveAreaChartColors(element);

    const result = createAreaChartData({
      labels,
      data: [
        ...data,
        {
          ...data[0]!,
          color: 'var(--custom)',
          pointColor: '#fff',
          tension: 0.7,
          borderWidth: 5,
          pointRadius: 2,
          pointHoverRadius: 3,
        },
      ],
      colors,
      rootElement: element,
      appearance: 'basic',
    });

    expect(result.datasets?.[0]).toMatchObject({
      tension: 0,
    });

    expect(result.datasets?.[1]).toMatchObject({
      borderColor: '#abcdef',
      pointBackgroundColor: '#fff',
      tension: 0.7,
      borderWidth: 5,
      pointRadius: 2,
      pointHoverRadius: 3,
    });
  });

  it('rejects empty resolved palette', () => {
    const element = root();

    expect(() =>
      createAreaChartData({
        labels,
        data,
        colors: {
          ...resolveAreaChartColors(element),
          series: [],
        },
        rootElement: element,
        appearance: 'basic',
      }),
    ).toThrow(/series color/);
  });

  it.each([
    ['#123456', '#12345666'],
    ['#123456ff', '#12345666'],
    ['rgb(1, 2, 3)', 'rgba(1, 2, 3, 0.4)'],
    ['rgba(1, 2, 3, 1)', 'rgba(1, 2, 3, 0.4)'],
    ['blue', 'blue'],
  ])('creates gradient for %s', (color, expected) => {
    const addColorStop = vi.fn();

    const createLinearGradient = vi.fn(() => ({
      addColorStop,
    }));

    const context = {
      chart: {
        chartArea: {
          top: 1,
          bottom: 10,
        },
        ctx: {
          createLinearGradient,
        },
      },
    } as unknown as ScriptableContext<'line'>;

    createAreaGradient(context, color);

    expect(addColorStop).toHaveBeenCalledWith(0, expected);
    expect(createLinearGradient).toHaveBeenCalledWith(0, 1, 0, 10);
  });
});

describe('AreaChart options', () => {
  it('creates defaults and tooltip callback', () => {
    const result = createAreaChartOptions({
      colors: resolveAreaChartColors(root()),
    });

    expect(result).toMatchObject({
      interaction: {
        mode: 'nearest',
        intersect: true,
      },
      plugins: {
        legend: {
          display: false,
        },
        crosshair: {
          enabled: false,
        },
      },
    });

    const callback = (
      result['plugins'] as unknown as {
        tooltip: {
          callbacks: {
            label: (item: TooltipItem<'line'>) => string;
          };
        };
      }
    ).tooltip.callbacks.label;

    expect(
      callback({
        dataset: {},
        formattedValue: '12',
      } as TooltipItem<'line'>),
    ).toBe('Dataset: 12');

    expect(
      callback({
        dataset: {
          label: 'Sales',
        },
        formattedValue: '12',
      } as TooltipItem<'line'>),
    ).toBe('Sales: 12');
  });

  it('merges overrides', () => {
    const result = createAreaChartOptions({
      colors: resolveAreaChartColors(root()),
      options: {
        crosshair: true,
        boldLabels: true,
        showLegend: true,
        fontSize: {
          x: 12,
          y: 14,
        },
        scales: {
          x: {
            grid: {
              display: true,
            },
          },
          y: {
            ticks: {
              color: '#fff',
            },
          },
        },
        plugins: {
          legend: {
            labels: {
              color: '#fff',
            },
          },
        },
      },
    });

    expect(result).toMatchObject({
      interaction: {
        mode: 'index',
        axis: 'x',
      },
      scales: {
        x: {
          grid: {
            display: true,
          },
          ticks: {
            font: {
              weight: 'bold',
              size: 12,
            },
          },
        },
        y: {
          ticks: {
            color: '#fff',
          },
        },
      },
      plugins: {
        legend: {
          display: true,
        },
      },
    });
  });
});
