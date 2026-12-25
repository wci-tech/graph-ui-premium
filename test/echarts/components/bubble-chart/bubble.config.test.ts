import { describe, expect, it } from 'vitest';

import { getBubbleConfig } from '@/components/echarts/components/bubble-chart/bubble.config';
import { BUBBLE_CHART_CONFIG } from '@/components/echarts/components/bubble-chart/base/BaseBubbleChart.constants';

type Definition = Parameters<typeof getBubbleConfig>[0];

const colors = {
  series: ['#123456', '#abcdef'],
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};

const definition = (overrides: Record<string, unknown> = {}): Definition =>
  ({ type: 'bubble', bubbleChartColors: colors, ...overrides }) as unknown as Definition;

describe('getBubbleConfig', () => {
  it('returns empty configuration for absent or empty palette', () => {
    expect(getBubbleConfig(definition({ bubbleChartColors: undefined }))).toEqual({});
    expect(getBubbleConfig(definition({ bubbleChartColors: { ...colors, series: [] } }))).toEqual(
      {},
    );
  });

  it('creates default options without series', () => {
    expect(getBubbleConfig(definition())).toMatchObject({
      series: [],
      animationDuration: BUBBLE_CHART_CONFIG.animationDuration,
      xAxis: { type: 'value', scale: true },
      yAxis: { type: 'value', scale: true },
      tooltip: { trigger: 'item', axisPointer: { show: false } },
      legend: { show: true },
    });
  });

  it('filters invalid data and creates scatter series with palette and name fallbacks', () => {
    const result = getBubbleConfig(
      definition({
        sizeMultiplier: 4,
        series: [
          {
            label: 'Sales',
            data: [[1, 2, 9], null, [1, 2], ['bad', 2, 3], [1, 'bad', 3], [1, 2, 'bad']],
          },
          {
            name: 'Forecast',
            data: [[3, 4, 16]],
            color: '#ffffff',
            borderColor: '#000000',
            borderWidth: 0,
          },
          { data: [] },
        ],
      }),
    );
    expect(result).toMatchObject({
      series: [
        {
          name: 'Sales',
          type: 'scatter',
          data: [[1, 2, 9]],
          itemStyle: { color: 'rgba(18, 52, 86, 0.53)', borderColor: '#123456', borderWidth: 2 },
        },
        {
          name: 'Forecast',
          itemStyle: { color: 'rgba(255, 255, 255, 0.53)', borderColor: '#000000', borderWidth: 0 },
        },
        { id: 'bubble-series-2', data: [] },
      ],
    });
    const items = result['series'] as unknown as Array<{ symbolSize: (value: unknown) => number }>;
    const symbolSize = items[0]?.symbolSize;
    expect(symbolSize).toBeTypeOf('function');
    expect(symbolSize?.([1, 2, 9])).toBe(12);
    expect(symbolSize?.([1, 2, -1])).toBe(0);
    expect(symbolSize?.({})).toBe(BUBBLE_CHART_CONFIG.defaultSymbolSize);
    expect(items[2]).not.toHaveProperty('name');
  });

  it('skips series with unresolved colors and uses default size', () => {
    const result = getBubbleConfig(
      definition({
        bubbleChartColors: { ...colors, series: ['', '#123456'] },
        series: [{ data: [[1, 2, 3]] }, { name: 'Valid', data: [[1, 2, 4]] }],
      }),
    );
    expect(result['series']).toHaveLength(1);
    const items = result['series'] as unknown as Array<{ symbolSize: (value: unknown) => number }>;
    expect(items[0]?.symbolSize([1, 2, 4])).toBe(2 * BUBBLE_CHART_CONFIG.sizeMultiplier);
  });

  it('formats single and multiple tooltip items and escapes HTML', () => {
    const result = getBubbleConfig(definition());
    const formatter = (result['tooltip'] as unknown as { formatter: (params: unknown) => string })
      .formatter;
    expect(formatter({ seriesName: '<A&B>', data: [1, 2, 3] })).toBe(
      '<b>&lt;A&amp;B&gt;</b><br/>X: 1<br/>Y: 2<br/>Value: 3',
    );
    expect(formatter([{ seriesName: 'Invalid', data: null }, { data: [1, 2, 3] }])).toBe(
      'Invalid<br/><b></b><br/>X: 1<br/>Y: 2<br/>Value: 3',
    );
    expect(formatter({ data: [] })).toBe('');
  });
});
