import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSTreemapProps } from '@/components/chartjs/engine-layer/adapters/treemap.adapter';

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps => ({
  type: 'treemap',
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

describe('adaptChartJSTreemapProps', () => {
  it('maps supported renderer properties and colors', () => {
    const options: NonNullable<EngineRendererProps['options']> = { height: 400 };
    const customStyles: NonNullable<EngineRendererProps['customStyles']> = {};
    const result = adaptChartJSTreemapProps(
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
    expect(adaptChartJSTreemapProps(createProps({ effect })).effect).toBe(effect);
  });

  it('omits missing optional properties and unsupported effects', () => {
    const result = adaptChartJSTreemapProps(createProps());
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
      adaptChartJSTreemapProps(
        createProps({
          effect: 'invalid-effect' as NonNullable<EngineRendererProps['effect']>,
        }),
      ),
    ).not.toHaveProperty('effect');
    expect(adaptChartJSTreemapProps(createProps({ colors: { axisText: 'black' } })).colors).toEqual(
      { axisText: 'black' },
    );
  });

  it('maps numeric values and falls back to generated labels', () => {
    const result = adaptChartJSTreemapProps(
      createProps({
        data: { labels: ['Jan'], series: [{ label: 'Revenue', data: [10, 20] }] },
      }),
    );
    expect(result.data).toEqual([
      { label: 'Jan', value: 10 },
      { label: 'Revenue 2', value: 20 },
    ]);
  });

  it('groups multiple series, preserves colors and skips nonnumeric data', () => {
    const result = adaptChartJSTreemapProps(
      createProps({
        data: {
          labels: ['Jan'],
          series: [
            { label: 'Revenue', data: [10], color: 'red' },
            { label: 'Profit', data: [5] },
            {
              label: 'Invalid',
              data: [[1, 2]] as unknown as EngineRendererProps['data']['series'][number]['data'],
            },
          ],
        },
      }),
    );
    expect(result.data).toEqual([
      { label: 'Jan', value: 10, group: 'Revenue', color: 'red' },
      { label: 'Jan', value: 5, group: 'Profit' },
    ]);
    expect(
      adaptChartJSTreemapProps(createProps({ data: { labels: [], series: [] } })).data,
    ).toEqual([]);
  });
});
