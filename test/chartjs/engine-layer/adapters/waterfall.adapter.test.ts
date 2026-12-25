import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSWaterfallProps } from '@/components/chartjs/engine-layer/adapters/waterfall.adapter';

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps => ({
  type: 'waterfall',
  resolvedEngine: 'chartjs',
  data: { labels: ['Jan', 'Feb'], series: [{ label: 'Revenue', data: [10, -5] }] },
  ...overrides,
});

const colors = {
  series: ['red', 'blue'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'gray',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};

describe('adaptChartJSWaterfallProps', () => {
  it('maps supported renderer properties and colors', () => {
    const options: NonNullable<EngineRendererProps['options']> = { height: 400 };
    const customStyles: NonNullable<EngineRendererProps['customStyles']> = {};
    const result = adaptChartJSWaterfallProps(
      createProps({
        colors,
        options,
        customStyles,
        effect: 'bounce',
        showDownload: false,
        downloadPlacement: 'top-right',
        className: 'custom-chart',
        testId: 'custom-id',
      }),
    );

    expect(result).toMatchObject({
      colors,
      options,
      rendererCustomStyles: customStyles,
      effect: 'bounce',
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'custom-chart',
      testId: 'custom-id',
    });
    expect(result).not.toHaveProperty('customStyles');
    expect(result.colors?.series).not.toBe(colors.series);
  });

  it.each([
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('preserves the supported "%s" effect', (effect) => {
    expect(adaptChartJSWaterfallProps(createProps({ effect })).effect).toBe(effect);
  });

  it('omits missing optional properties and unsupported effects', () => {
    const result = adaptChartJSWaterfallProps(createProps());
    for (const key of [
      'colors',
      'options',
      'effect',
      'showDownload',
      'downloadPlacement',
      'rendererCustomStyles',
      'className',
      'testId',
    ]) {
      expect(result).not.toHaveProperty(key);
    }
    expect(
      adaptChartJSWaterfallProps(
        createProps({
          effect: 'invalid-effect' as NonNullable<EngineRendererProps['effect']>,
        }),
      ),
    ).not.toHaveProperty('effect');
    expect(
      adaptChartJSWaterfallProps(createProps({ colors: { axisText: 'black' } })).colors,
    ).toEqual({ axisText: 'black' });
  });

  it('copies labels and maps only the first numeric series', () => {
    const labels = ['Jan', 'Feb'];
    const result = adaptChartJSWaterfallProps(
      createProps({
        data: {
          labels,
          series: [
            { label: 'Revenue', data: [10, -5] },
            { label: 'Ignored', data: [99, 99] },
          ],
        },
      }),
    );
    expect(result.labels).toEqual(labels);
    expect(result.labels).not.toBe(labels);
    expect(result.data).toEqual([10, -5]);
  });

  it('returns empty values when no series is provided', () => {
    expect(
      adaptChartJSWaterfallProps(
        createProps({
          data: { labels: [], series: [] },
        }),
      ),
    ).toMatchObject({ labels: [], data: [] });
  });
});
