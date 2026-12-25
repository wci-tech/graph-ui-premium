import { describe, expect, it } from 'vitest';

import { adaptEChartsPieProps } from '@/components/echarts/engine-layer/adapters/pieChart.adapter';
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
    type: 'pie',
    resolvedEngine: 'echarts',
    data,
    ...overrides,
  }) as unknown as EngineRendererProps;

describe('adaptEChartsPieProps', () => {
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
    const result = adaptEChartsPieProps(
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
      data: { labels: ['Jan', 'Feb'], label: 'A', data: [1, 2] },
      colors: {
        series: ['red'],
        tooltipBackground: 'white',
        tooltipText: 'black',
        tooltipBorder: 'gray',
        label: 'blue',
        border: 'black',
        crosshair: 'black',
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
    expect(adaptEChartsPieProps(createProps({ effect })).effect).toBe(effect);
  });

  it('omits missing and unsupported options', () => {
    const result = adaptEChartsPieProps(createProps());
    expect(result.effect).toBeUndefined();
    expect(result.colors).toBeUndefined();
    expect(result.options).toBeUndefined();
    expect(
      adaptEChartsPieProps(
        createProps({ effect: 'invalid' } as unknown as Partial<EngineRendererProps>),
      ).effect,
    ).toBeUndefined();
    expect(adaptEChartsPieProps(createProps({ colors: { axisText: 'red' } })).colors).toEqual({
      label: 'red',
    });
  });

  it('handles empty series', () => {
    const result = adaptEChartsPieProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.data).toEqual({ labels: [], data: [] });
  });
});
