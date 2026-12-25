import { describe, expect, it } from 'vitest';
import { getFunnelConfig } from '@/components/echarts/components/funnel-chart/funnel.config';
import type { FunnelChartDefinition } from '@/components/echarts/components/funnel-chart/base/BaseFunnelChart.utils';

const definition: FunnelChartDefinition = {
  type: 'funnel',
  labels: ['A', 'B', 'C'],
  series: [
    { label: 'Sales', data: [10, 5], colors: ['red', 'blue'] },
    { label: '', data: [1], colors: ['green'] },
  ],
  funnelAlign: 'center',
  sort: 'descending',
  gap: 4,
  minSize: '0%',
  maxSize: '100%',
  showLegend: true,
  boldLabels: false,
  boldLegends: false,
  funnelChartColors: {
    series: ['red'],
    axisText: '#111',
    axisLine: '#222',
    grid: '#333',
    tooltipBackground: '#444',
    tooltipText: '#555',
    tooltipBorder: '#666',
  },
};
describe('getFunnelConfig', () => {
  it('builds each series with fallback names, missing values and cycling colors', () => {
    expect(getFunnelConfig(definition)).toMatchObject({
      xAxis: { show: false },
      yAxis: { show: false },
      tooltip: { trigger: 'item', backgroundColor: '#444' },
      legend: { show: true, textStyle: { fontWeight: 'normal' } },
      series: [
        {
          id: 'funnel-series-0',
          name: 'Sales',
          label: { fontWeight: 'normal' },
          data: [
            { name: 'A', value: 10, itemStyle: { color: 'red' } },
            { name: 'B', value: 5, itemStyle: { color: 'blue' } },
            { name: 'C', value: 0, itemStyle: { color: 'red' } },
          ],
        },
        { id: 'funnel-series-1', name: 'Conversion' },
      ],
    });
  });
  it('uses bold labels and legends', () => {
    expect(
      getFunnelConfig({ ...definition, boldLabels: true, boldLegends: true, showLegend: false }),
    ).toMatchObject({
      legend: { show: false, textStyle: { fontWeight: 'bold' } },
      series: [{ label: { fontWeight: 'bold' } }, { label: { fontWeight: 'bold' } }],
    });
  });
});
