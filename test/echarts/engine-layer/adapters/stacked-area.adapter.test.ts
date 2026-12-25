import { describe, expect, it } from 'vitest';

import { adaptEChartsStackedAreaProps } from '@/components/echarts/engine-layer/adapters/stacked-area.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

const data = {
  labels: ['Jan', 'Feb'],
  series: [
    { label: 'A', data: [1, 2], color: 'red', pointColor: 'blue', pointRadius: 4, borderWidth: 2 },
    { label: 'B', data: [] },
    { label: 'C', data: [] },
  ],
};

const createProps = (overrides: Partial<EngineRendererProps> = {}): EngineRendererProps =>
  ({
    type: 'stacked-area',
    resolvedEngine: 'echarts',
    data,
    ...overrides,
  }) as unknown as EngineRendererProps;

describe('adaptEChartsStackedAreaProps', () => {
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
    const result = adaptEChartsStackedAreaProps(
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
          {
            label: 'A',
            data: [1, 2],
            color: 'red',
            pointColor: 'blue',
            pointRadius: 4,
            borderWidth: 2,
          },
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
    expect(adaptEChartsStackedAreaProps(createProps({ effect })).effect).toBe(effect);
  });

  it('omits missing and unsupported options', () => {
    const result = adaptEChartsStackedAreaProps(createProps());
    expect(result.effect).toBeUndefined();
    expect(result.colors).toBeUndefined();
    expect(result.options).toBeUndefined();
    expect(
      adaptEChartsStackedAreaProps(
        createProps({ effect: 'invalid' } as unknown as Partial<EngineRendererProps>),
      ).effect,
    ).toBeUndefined();
    expect(
      adaptEChartsStackedAreaProps(createProps({ colors: { axisText: 'red' } })).colors,
    ).toEqual({ axisText: 'red' });
  });

  it('handles empty series', () => {
    const result = adaptEChartsStackedAreaProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.data).toEqual({ series: [], labels: [] });
  });

  it.each(['basic', 'smooth'] as const)('supports appearance %s', (appearance) => {
    expect(adaptEChartsStackedAreaProps(createProps({ appearance })).appearance).toBe(appearance);
  });

  it('omits unsupported and missing appearances', () => {
    expect(adaptEChartsStackedAreaProps(createProps()).appearance).toBeUndefined();
    expect(
      adaptEChartsStackedAreaProps(
        createProps({ appearance: 'invalid' } as unknown as Partial<EngineRendererProps>),
      ).appearance,
    ).toBeUndefined();
  });
});
