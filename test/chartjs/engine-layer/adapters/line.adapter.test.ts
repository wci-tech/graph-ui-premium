import { describe, expect, it, vi } from 'vitest';
import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSLineProps } from '@/components/chartjs/engine-layer/adapters/line.adapter';
import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';

vi.mock('@/common/utils/adaptersHelper.utils', () => ({
  toNumberSeriesData: vi.fn((data: unknown) => data),
}));

type Props = EngineRendererProps;
const createProps = (overrides: Partial<Props> = {}): Props => ({
  type: 'line' as Props['type'],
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

describe('adaptChartJSLineProps', () => {
  it('maps renderer properties and colors', () => {
    const options = { showLegend: true };
    const customStyles = {};
    const result = adaptChartJSLineProps(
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
      adaptChartJSLineProps(createProps({ colors: { axisText: 'red' } })).colors,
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
    expect(adaptChartJSLineProps(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported optional properties', () => {
    const result = adaptChartJSLineProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.effect).toBe(undefined);
    expect(result).not.toHaveProperty('colors');
    expect(result).not.toHaveProperty('options');
    expect(result).not.toHaveProperty('rendererCustomStyles');
    expect(
      adaptChartJSLineProps(createProps({ effect: 'invalid' as NonNullable<Props['effect']> }))
        .effect,
    ).toBe(undefined);
  });
  it('maps numeric series', () => {
    const props = createProps();
    const result = adaptChartJSLineProps(props);
    expect(toNumberSeriesData).toHaveBeenCalledWith([10]);
    expect(result.labels).toEqual(['Jan']);
    expect(result.data).toEqual([{ label: 'Revenue', data: [10] }]);
    expect(adaptChartJSLineProps(createProps({ data: { labels: [], series: [] } })).data).toEqual(
      [],
    );
  });
  it.each(['basic', 'solid', 'smooth', 'dashed', 'dotted', 'stepped', 'invalid'] as const)(
    'maps appearance %s',
    (appearance) => {
      expect(
        adaptChartJSLineProps(
          createProps({ appearance: appearance as NonNullable<Props['appearance']> }),
        ).appearance,
      ).toBe(appearance === 'basic' ? 'solid' : appearance === 'invalid' ? undefined : appearance);
    },
  );
});
