import { describe, expect, it, vi } from 'vitest';
import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSGaugeMeterProps } from '@/components/chartjs/engine-layer/adapters/gauge-meter.adapter';
import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';

vi.mock('@/common/utils/adaptersHelper.utils', () => ({
  toNumberSeriesData: vi.fn((data: unknown) => data),
}));

type Props = EngineRendererProps;
const createProps = (overrides: Partial<Props> = {}): Props => ({
  type: 'gauge-meter' as Props['type'],
  resolvedEngine: 'chartjs',
  data: { labels: ['Jan'], series: [{ label: 'Revenue', data: [10] }] },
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

describe('adaptChartJSGaugeMeterProps', () => {
  it('maps renderer properties and colors', () => {
    const options = { showLegend: true };
    const customStyles = {};
    const result = adaptChartJSGaugeMeterProps(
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
      adaptChartJSGaugeMeterProps(createProps({ colors: { axisText: 'red' } })).colors,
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
    expect(adaptChartJSGaugeMeterProps(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported optional properties', () => {
    const result = adaptChartJSGaugeMeterProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.effect).toBe('none');
    expect(result).not.toHaveProperty('colors');
    expect(result).not.toHaveProperty('options');
    expect(result).not.toHaveProperty('rendererCustomStyles');
    expect(
      adaptChartJSGaugeMeterProps(
        createProps({ effect: 'invalid' as NonNullable<Props['effect']> }),
      ).effect,
    ).toBe('none');
  });
  it('maps numeric series', () => {
    const props = createProps();
    const result = adaptChartJSGaugeMeterProps(props);
    expect(toNumberSeriesData).toHaveBeenCalledWith([10]);
    expect(result.labels).toEqual(['Jan']);
    expect(result.data).toEqual([10]);
    expect(
      adaptChartJSGaugeMeterProps(createProps({ data: { labels: [], series: [] } })).data,
    ).toEqual([]);
  });
  it.each([0, 42, NaN, Infinity, '42'])('validates gauge value %s', (value) => {
    const result = adaptChartJSGaugeMeterProps(
      createProps({ options: { value } as unknown as NonNullable<Props['options']> }),
    );
    expect(result.value).toBe(
      typeof value === 'number' && Number.isFinite(value) ? value : undefined,
    );
  });
});
