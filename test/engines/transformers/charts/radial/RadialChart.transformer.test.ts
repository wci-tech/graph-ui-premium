import { describe, expect, it } from 'vitest';

import { transformRadialChartData } from '@/engines/transformers/charts/radial/RadialChart.transformer';
import { transformGaugeMeterData } from '@/engines/transformers/charts/radial/GaugeMeter.transformer';
import { transformRadarChartData } from '@/engines/transformers/charts/radial/RadarChart.transformer';

describe('RadialChart transformer', () => {
  it('exposes chart aliases without changing the shared implementation', () => {
    for (const alias of [transformGaugeMeterData, transformRadarChartData])
      expect(alias).toBe(transformRadialChartData);
  });
  it('transforms categorical rows', () => {
    expect(
      transformRadialChartData([{ name: 'A', value: '2' }], {
        labelKey: 'name',
        series: [{ key: 'value', label: 'Sales' }],
      }),
    ).toEqual({ labels: ['A'], series: [{ label: 'Sales', data: [2] }] });
  });
});
