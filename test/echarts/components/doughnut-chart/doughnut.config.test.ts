import { describe, expect, it } from 'vitest';

import { getDoughnutConfig } from '@/components/echarts/components/doughnut-chart/doughnut.config';

type Definition = Parameters<typeof getDoughnutConfig>[0];
const colors = {
  series: ['#123456', '#abcdef'],
  border: '#111111',
  legendText: '#222222',
  tooltipBackground: '#333333',
  tooltipText: '#444444',
  tooltipBorder: '#555555',
};
const definition = (overrides: Record<string, unknown> = {}): Definition =>
  ({
    type: 'doughnut',
    labels: ['A', 'B'],
    series: [{ label: 'Sales', data: [10, 20] }],
    doughnutChartColors: colors,
    ...overrides,
  }) as unknown as Definition;

describe('getDoughnutConfig', () => {
  it('returns empty options for absent colors, palettes or series', () => {
    expect(getDoughnutConfig(definition({ doughnutChartColors: undefined }))).toEqual({});
    expect(
      getDoughnutConfig(definition({ doughnutChartColors: { ...colors, series: [] } })),
    ).toEqual({});
    expect(getDoughnutConfig(definition({ series: [] }))).toEqual({});
  });

  it('creates default ring, tooltip, legend and data colors', () => {
    expect(getDoughnutConfig(definition())).toMatchObject({
      legend: { show: true, textStyle: { fontWeight: 'normal' } },
      tooltip: { trigger: 'item' },
      series: [
        {
          type: 'pie',
          name: 'Sales',
          radius: ['56%', '80%'],
          data: [
            { name: 'A', value: 10, itemStyle: { color: '#123456' } },
            { name: 'B', value: 20, itemStyle: { color: '#abcdef' } },
          ],
        },
      ],
    });
  });

  it('creates multiple concentric rings with explicit colors', () => {
    expect(
      getDoughnutConfig(
        definition({
          series: [
            { label: 'Outer', data: [10, 20] },
            { label: 'Inner', data: [10, 'invalid', 30], color: '#fff' },
          ],
          doughnutChartOptions: { boldLegends: true },
        }),
      ),
    ).toMatchObject({
      legend: { textStyle: { fontWeight: 'bold' } },
      series: [
        { radius: ['68%', '80%'] },
        {
          radius: ['56%', '68%'],
          data: [
            { value: 10, itemStyle: { color: '#fff' } },
            { value: 0 },
            { name: '', value: 30 },
          ],
        },
      ],
    });
  });

  it.each([
    [20, 80, [20, 80]],
    ['50%', 80, [40, 80]],
    [20, '80%', [20, '80%']],
    ['20px', '80%', ['20px', '80%']],
    ['50%', '80px', ['50%', '80px']],
    ['bad%', '80%', ['bad%', '80%']],
    ['50%', 'bad%', ['50%', 'bad%']],
  ] as const)('resolves radius %s / %s', (innerRadius, outerRadius, expected) => {
    expect(
      getDoughnutConfig(
        definition({ doughnutChartOptions: { innerRadius, outerRadius, boldLabels: true } }),
      ),
    ).toMatchObject({
      legend: { textStyle: { fontWeight: 'bold' } },
      series: [{ radius: expected }],
    });
  });

  it('rejects unresolved slice color', () => {
    expect(() =>
      getDoughnutConfig(definition({ doughnutChartColors: { ...colors, series: [''] } })),
    ).toThrow(/series color/);
  });
});
