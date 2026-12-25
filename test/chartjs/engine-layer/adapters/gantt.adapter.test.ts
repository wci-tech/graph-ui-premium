import { describe, expect, it, vi } from 'vitest';
import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSGanttProps } from '@/components/chartjs/engine-layer/adapters/gantt.adapter';

vi.mock('@/common/utils/adaptersHelper.utils', () => ({
  toGanttSeriesData: vi.fn((data: unknown) => data),
}));

type Props = EngineRendererProps;
const createProps = (overrides: Partial<Props> = {}): Props => ({
  type: 'gantt' as Props['type'],
  resolvedEngine: 'chartjs',
  data: { labels: ['Jan'], series: [{ label: 'Revenue', data: [] }] },
  ...overrides,
});

const colors = {
  series: ['red'],
  axisText: 'black',
  axisLine: 'gray',
  grid: 'silver',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};

describe('adaptChartJSGanttProps', () => {
  it('maps renderer properties and colors', () => {
    const options = { showLegend: true };
    const customStyles = {};
    const result = adaptChartJSGanttProps(
      createProps({
        colors,
        options,
        customStyles,
        effect: 'bounce',
        showDownload: false,
        downloadPlacement: 'top-right',
        className: 'custom',
        testId: 'chart',
      }),
    );
    expect(result).toMatchObject({
      effect: 'bounce',
      options,
      rendererCustomStyles: customStyles,
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'custom',
      testId: 'chart',
      colors: { series: ['red'], tooltipText: 'black' },
    });
    expect(result.colors?.series).not.toBe(colors.series);
    expect(
      adaptChartJSGanttProps(createProps({ colors: { axisText: 'red' } })).colors,
    ).not.toHaveProperty('series');
  });

  it.each([
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('preserves effect %s', (effect) => {
    expect(adaptChartJSGanttProps(createProps({ effect })).effect).toBe(effect);
  });

  it('handles missing and unsupported optional properties', () => {
    const result = adaptChartJSGanttProps(createProps({ data: { labels: [], series: [] } }));
    expect(result.effect).toBe('none');
    expect(result).not.toHaveProperty('colors');
    expect(result).not.toHaveProperty('options');
    expect(result).not.toHaveProperty('rendererCustomStyles');
    expect(
      adaptChartJSGanttProps(createProps({ effect: 'invalid' as NonNullable<Props['effect']> }))
        .effect,
    ).toBe('none');
  });
  it('preserves task colors and falls back to series colors', () => {
    const tasks = [
      { label: 'A', start: '2026-01-01', end: '2026-01-02', color: 'red' },
      { label: 'B', start: '2026-01-02', end: '2026-01-03' },
    ];
    const data = {
      labels: [],
      series: [{ label: 'Tasks', color: 'blue', data: tasks }],
    } as unknown as Props['data'];
    expect(adaptChartJSGanttProps(createProps({ data })).data).toEqual([
      tasks[0],
      { ...tasks[1], color: 'blue' },
    ]);
  });
});
