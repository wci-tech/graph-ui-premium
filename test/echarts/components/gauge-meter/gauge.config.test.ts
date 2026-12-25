import { describe, expect, it } from 'vitest';
import { getGaugeConfig } from '@/components/echarts/components/gauge-meter/gauge.config';
import type { GaugeMeterDefinition } from '@/components/echarts/components/gauge-meter/base/BaseGaugeMeter.utils';

const definition: GaugeMeterDefinition = {
  type: 'gauge',
  labels: ['Score'],
  data: [25, 0, -10, NaN, 75],
  value: 50,
  gaugeMeterColors: {
    series: ['red', 'blue'],
    needle: '#111',
    label: '#222',
    score: '#333',
    scoreLabel: '#444',
    axisLine: '#555',
    tooltipBackground: '#666',
    tooltipText: '#777',
    tooltipBorder: '#888',
  },
};
const config = (value: unknown) => getGaugeConfig(value as Parameters<typeof getGaugeConfig>[0]);
type GaugeSeries = {
  axisLabel: { formatter: (value: number) => string };
  detail: { formatter: (value: number) => string };
};

describe('getGaugeConfig', () => {
  it('returns an empty config for absent or empty palettes', () => {
    expect(config({})).toEqual({});
    expect(
      config({ ...definition, gaugeMeterColors: { ...definition.gaugeMeterColors, series: [] } }),
    ).toEqual({});
  });
  it('builds native gauge data and formats score and tooltip', () => {
    const result = config(definition);
    expect(result).toMatchObject({
      series: [
        {
          type: 'gauge',
          min: 0,
          max: 100,
          splitNumber: 10,
          startAngle: 180,
          endAngle: 0,
          radius: '90%',
          center: ['50%', '60%'],
          axisLine: {
            lineStyle: {
              color: [
                [0.25, 'red'],
                [1, 'red'],
              ],
            },
          },
          detail: { fontWeight: 700 },
          data: [{ value: 50, name: 'Score' }],
        },
      ],
    });
    const series = (result.series as unknown as GaugeSeries[])?.[0];
    expect(series?.axisLabel.formatter(12.3456789)).toBe('12.3457');
    expect(series?.detail.formatter(50)).toBe('50');
    const tooltip = result.tooltip as unknown as { formatter: (params: unknown) => string };
    expect(tooltip.formatter({ name: 'Score', value: 50 })).toBe('Score: 50');
    expect(tooltip.formatter([{ name: 'Score', value: 50 }])).toBe('Score: 50');
    expect(tooltip.formatter([])).toBe('');
    expect(config({ gaugeMeterColors: definition.gaugeMeterColors })).toMatchObject({
      series: [
        { axisLine: { lineStyle: { color: [[1, '#555']] } }, data: [{ value: 0, name: 'Score' }] },
      ],
    });
    expect(
      config({
        ...definition,
        data: [100],
        gaugeMeterColors: { ...definition.gaugeMeterColors, series: Array<string>(1) },
      }),
    ).toMatchObject({ series: [{ axisLine: { lineStyle: { color: [[1, '#555']] } } }] });
  });
  it('applies full dial options and optional segment labels', () => {
    const result = config({
      ...definition,
      gaugeMeterOptions: {
        startAngle: 225,
        endAngle: -45,
        splitNumber: 101,
        radius: '85%',
        unit: '%',
        label: 'Quality',
        min: 0,
        max: 200,
        axisLineWidth: 15,
        pointerLength: '70%',
        pointerWidth: 8,
        showBoundaryLabels: false,
        showSegmentLabels: true,
        boundaryLabelColor: 'orange',
        segmentLabelColor: 'purple',
        boldScore: false,
      },
    });
    expect(result).toMatchObject({
      series: [
        {
          center: ['50%', '50%'],
          startAngle: 225,
          endAngle: -45,
          radius: '85%',
          splitNumber: 100,
          axisLine: { lineStyle: { width: 15 } },
          pointer: { length: '70%', width: 8 },
          axisLabel: { show: false, color: 'orange' },
          detail: { fontWeight: 400, offsetCenter: [0, '72%'] },
          title: { offsetCenter: [0, '92%'] },
          data: [{ value: 50, name: 'Quality' }],
        },
        {
          id: 'gauge-segment-labels',
          silent: true,
          title: { color: 'purple' },
          data: [{ name: '50', value: 50 }],
        },
      ],
    });
    const series = (result.series as unknown as GaugeSeries[])?.[0];
    expect(series?.detail.formatter(50)).toBe('50%');
    const tooltip = result.tooltip as unknown as { formatter: (params: unknown) => string };
    expect(tooltip.formatter({ name: 'Quality', value: 50 })).toBe('Quality: 50%');
  });
  it.each([
    [0, 90, -270],
    [0, 0, -360],
    [NaN, NaN, 0],
  ])('normalizes start %s and end %s', (startAngle, endAngle, expected) => {
    expect(
      config({ ...definition, gaugeMeterOptions: { startAngle, endAngle, splitNumber: NaN } }),
    ).toMatchObject({ series: [{ endAngle: expected, splitNumber: 10 }] });
  });
  it('omits segment labels for empty, single and disabled data', () => {
    expect(
      config({ ...definition, data: [], gaugeMeterOptions: { showSegmentLabels: true } }).series,
    ).toHaveLength(1);
    expect(
      config({
        ...definition,
        data: [100],
        gaugeMeterOptions: { showSegmentLabels: true, splitNumber: 0 },
      }).series,
    ).toHaveLength(1);
    expect(
      config({
        ...definition,
        gaugeMeterOptions: { showSegmentLabels: true, center: ['40%', '50%'] },
      }),
    ).toMatchObject({ series: [{ center: ['40%', '50%'] }, { title: { color: '#222' } }] });
  });
});
