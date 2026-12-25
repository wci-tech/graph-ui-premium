import { describe, expect, it, vi } from 'vitest';
import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSHeatmapProps } from '@/components/chartjs/engine-layer/adapters/heatmap.adapter';

vi.mock('@/common/utils/adaptersHelper.utils', () => ({
  toHeatmapSeriesData: vi.fn((data: unknown) => data),
}));

type Props = EngineRendererProps;
const createProps = (overrides: Partial<Props> = {}): Props => ({
  type: 'heatmap' as Props['type'],
  resolvedEngine: 'chartjs',
  data: { labels: ['Jan'], series: [{ label: 'Revenue', data: [] }] },
  ...overrides,
});

const colors = {
  series: ['red'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'silver',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};

describe('adaptChartJSHeatmapProps', () => {
  it('maps renderer properties and colors', () => {
    const options = { showLegend: true };
    const customStyles = {};
    const result = adaptChartJSHeatmapProps(
      createProps({
        colors,
        options,
        customStyles,
        effect: 'bounce',
        showDownload: false,
        downloadPlacement: 'top-right',
        className: 'custom',
        testId: 'chart',
      }),
    );
    expect(result).toMatchObject({
      effect: 'bounce',
      options,
      rendererCustomStyles: customStyles,
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'custom',
      testId: 'chart',
      colors: { series: ['red'], tooltipText: 'black' },
    });
    expect(result.colors?.series).not.toBe(colors.series);
    expect(
      adaptChartJSHeatmapProps(createProps({ colors: { axisText: 'red' } })).colors,
    ).not.toHaveProperty('series');
  });

  it.each([
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('preserves effect %s', (effect) => {
    expect(adaptChartJSHeatmapProps(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported optional properties', () => {
    const result = adaptChartJSHeatmapProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.effect).toBe('none');
    expect(result).not.toHaveProperty('colors');
    expect(result).not.toHaveProperty('options');
    expect(result).not.toHaveProperty('rendererCustomStyles');
    expect(
      adaptChartJSHeatmapProps(createProps({ effect: 'invalid' as NonNullable<Props['effect']> }))
        .effect,
    ).toBe('none');
  });
  it('filters invalid values and excluded labels and resolves point colors', () => {
    const points = [
      { x: 'Jan', y: 'A', v: 1, color: 'red' },
      { x: 'Jan', y: 'B', v: 2 },
      { x: 'Jan', y: 'C', v: 3, color: 5 },
      { x: 'Feb', y: 'A', v: 4 },
      { x: 'Jan', y: 'D', v: NaN },
    ];
    const data = {
      labels: ['Jan'],
      series: [{ label: 'Heat', color: 'blue', data: points }],
    } as unknown as Props['data'];
    expect(adaptChartJSHeatmapProps(createProps({ data }))).toMatchObject({
      xLabels: ['Jan'],
      yLabels: ['A', 'B', 'C'],
      label: 'Heat',
      data: [points[0], { ...points[1], color: 'blue' }, { ...points[2], color: 'blue' }],
    });
    expect(
      adaptChartJSHeatmapProps(createProps({ data: { ...data, labels: [] } })).xLabels,
    ).toEqual(['Jan', 'Feb']);
  });
});
