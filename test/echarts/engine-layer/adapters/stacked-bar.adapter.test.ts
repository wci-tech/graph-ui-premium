import { describe, expect, it } from 'vitest';

import { adaptEChartsStackedBarProps } from '@/components/echarts/engine-layer/adapters/stacked-bar.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

const data = {
  labels: ['Jan', 'Feb'],
  series: [
    { label: 'A', data: [1, 2], color: 'red', borderRadius: 5 },
    { label: 'B', data: [] },
    { label: 'C', data: [], borderRadius: 'invalid' },
  ],
};

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'stacked-bar',
    resolvedEngine: 'echarts',
    data,
    ...overrides,
  }) as unknown as EngineRendererProps;

describe('adaptEChartsStackedBarProps', () => {
  it('maps data, colors and renderer properties', () => {
    const colors = {
      series: ['red'],
      axisText: 'blue',
      axisLine: 'black',
      grid: 'gray',
      tooltipBackground: 'white',
      tooltipText: 'black',
      tooltipBorder: 'gray',
    };
    const options = {};
    const customStyles = {};
    const result = adaptEChartsStackedBarProps(
      createProps({
        colors,
        options,
        customStyles,
        effect: 'elastic',
        showDownload: false,
        downloadPlacement: 'top-right',
        className: 'chart',
        testId: 'chart-test',
      }),
    );
    expect(result).toMatchObject({
      data: {
        series: [
          { label: 'A', data: [1, 2], color: 'red', borderRadius: 5 },
          { label: 'B', data: [] },
          { label: 'C', data: [] },
        ],
        labels: ['Jan', 'Feb'],
      },
      colors: {
        series: ['red'],
        axisText: 'blue',
        axisLine: 'black',
        grid: 'gray',
        tooltipBackground: 'white',
        tooltipText: 'black',
        tooltipBorder: 'gray',
      },
      options,
      rendererCustomStyles: customStyles,
      effect: 'elastic',
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'chart',
      testId: 'chart-test',
    });
  });

  it.each([
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('supports effect %s', (effect) => {
    expect(adaptEChartsStackedBarProps(createProps({ effect })).effect).toBe(effect);
  });

  it('omits missing and unsupported options', () => {
    const result = adaptEChartsStackedBarProps(createProps());
    expect(result.effect).toBeUndefined();
    expect(result.colors).toBeUndefined();
    expect(result.options).toBeUndefined();
    expect(
      adaptEChartsStackedBarProps(
        createProps({ effect: 'invalid' } as unknown as Partial<EngineRendererProps>),
      ).effect,
    ).toBeUndefined();
    expect(
      adaptEChartsStackedBarProps(createProps({ colors: { axisText: 'red' } })).colors,
    ).toEqual({ axisText: 'red' });
  });

  it('handles empty series', () => {
    const result = adaptEChartsStackedBarProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.data).toEqual({ series: [], labels: [] });
  });
});
