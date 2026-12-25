import { describe, expect, it } from 'vitest';

import { adaptEChartsRadarProps } from '@/components/echarts/engine-layer/adapters/radarChart.adapter';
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
    type: 'radar',
    resolvedEngine: 'echarts',
    data,
    ...overrides,
  }) as unknown as EngineRendererProps;

describe('adaptEChartsRadarProps', () => {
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
    const result = adaptEChartsRadarProps(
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
    expect(adaptEChartsRadarProps(createProps({ effect })).effect).toBe(effect);
  });

  it('omits missing and unsupported options', () => {
    const result = adaptEChartsRadarProps(createProps());
    expect(result.effect).toBeUndefined();
    expect(result.colors).toBeUndefined();
    expect(result.options).toBeUndefined();
    expect(
      adaptEChartsRadarProps(
        createProps({ effect: 'invalid' } as unknown as Partial<EngineRendererProps>),
      ).effect,
    ).toBeUndefined();
    expect(adaptEChartsRadarProps(createProps({ colors: { axisText: 'red' } })).colors).toEqual({
      axisText: 'red',
    });
  });

  it('handles empty series', () => {
    const result = adaptEChartsRadarProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.data).toEqual({ series: [], labels: [] });
  });
});
