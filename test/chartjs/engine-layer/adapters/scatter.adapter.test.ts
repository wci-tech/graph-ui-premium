import { describe, expect, it, vi } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSScatterProps } from '@/components/chartjs/engine-layer/adapters/scatter.adapter';

vi.mock('@/common/utils/adaptersHelper.utils', () => ({
  toScatterPointSeriesData: vi.fn(() => [{ x: 1, y: 2 }]),
}));

const adapt = adaptChartJSScatterProps;

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps => ({
  type: 'scatter',
  resolvedEngine: 'chartjs',
  data: {
    labels: ['Jan'],
    series: [
      { label: 'Revenue', data: [{ x: 1, y: 2 }] },
    ] as unknown as EngineRendererProps['data']['series'],
  },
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

describe('adaptChartJSScatterProps', () => {
  it('maps supported data, colors and renderer properties', () => {
    const options: NonNullable<EngineRendererProps['options']> = { showLegend: true };
    const customStyles: NonNullable<EngineRendererProps['customStyles']> = {};
    const series = [
      {
        label: 'Revenue',
        data: [{ x: 1, y: 2 }],
        color: 'red',
        pointColor: 'blue',
        pointRadius: 4,
        borderWidth: 2,
      },
      { label: 'Profit', data: [{ x: 1, y: 2 }] },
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
      data: [
        {
          label: 'Revenue',
          data: [{ x: 1, y: 2 }],
          color: 'red',
          pointColor: 'blue',
          pointRadius: 4,
          borderWidth: 2,
        },
        { label: 'Profit', data: [{ x: 1, y: 2 }] },
      ],
      colors,
      effect: 'bounce',
      options,
      showDownload: false,
      downloadPlacement: 'top-right',
      rendererCustomStyles: customStyles,
      className: 'custom-chart',
      testId: 'chart-test',
    });
    expect(result.colors?.series).not.toBe(colors.series);
  });

  it('omits optional properties and supports empty series', () => {
    const result = adapt(createProps({ data: { labels: [], series: [] } }));
    expect(result).toEqual({ data: [] });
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
