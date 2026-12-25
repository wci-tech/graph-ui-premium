import { describe, expect, it, vi } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSPieProps } from '@/components/chartjs/engine-layer/adapters/pieChart.adapter';

vi.mock('@/common/utils/adaptersHelper.utils', () => ({
  toNumberSeriesData: vi.fn(() => [10]),
}));

const adapt = adaptChartJSPieProps;

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps => ({
  type: 'pie',
  resolvedEngine: 'chartjs',
  data: { labels: ['Jan'], series: [{ label: 'Revenue', data: [10] }] },
  ...overrides,
});

const colors = {
  series: ['red', 'blue'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'silver',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};

describe('adaptChartJSPieProps', () => {
  it('maps supported data, colors and renderer properties', () => {
    const options: NonNullable<EngineRendererProps['options']> = { showLegend: true };
    const customStyles: NonNullable<EngineRendererProps['customStyles']> = {};
    const series = [
      { label: 'Revenue', data: [10], color: 'red' },
      { label: 'Profit', data: [10] },
    ];
    const props = createProps({
      data: { labels: ['Jan'], series: series as unknown as EngineRendererProps['data']['series'] },
      colors,
      options,
      effect: 'bounce',
      showDownload: false,
      downloadPlacement: 'top-right',
      customStyles,
      className: 'custom-chart',
      testId: 'chart-test',
    });
    const result = adapt(props);
    expect(result).toEqual({
      labels: ['Jan'],
      label: 'Revenue',
      data: [10],
      colors: {
        series: colors.series,
        label: 'black',
        border: 'gray',
        crosshair: 'gray',
        tooltipBackground: 'white',
        tooltipText: 'black',
        tooltipBorder: 'gray',
      },
      effect: 'bounce',
      options,
      showDownload: false,
      downloadPlacement: 'top-right',
      rendererCustomStyles: customStyles,
      className: 'custom-chart',
      testId: 'chart-test',
    });
    expect(result.colors?.series).not.toBe(colors.series);
    expect(result.labels).not.toBe(props.data.labels);
  });

  it('omits optional properties and supports empty series', () => {
    const result = adapt(createProps({ data: { labels: [], series: [] } }));
    expect(result).toEqual({ data: [], labels: [] });
  });

  it('preserves supported effects and omits unsupported effects', () => {
    for (const effect of [
      'none',
      'bounce',
      'wobble',
      'elastic',
      'progressive-trace',
      'elastic-glide',
      'staggered-reveal',
    ] as const) {
      expect(adapt(createProps({ effect })).effect).toBe(effect);
    }
    expect(
      adapt(createProps({ effect: 'invalid' as NonNullable<EngineRendererProps['effect']> })),
    ).not.toHaveProperty('effect');
  });

  it('omits missing palette while preserving other color overrides', () => {
    expect(adapt(createProps({ colors: { tooltipText: 'white' } })).colors).toEqual({
      tooltipText: 'white',
    });
  });
});
