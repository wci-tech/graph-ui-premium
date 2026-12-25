import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSDoughnutProps } from '@/components/chartjs/engine-layer/adapters/doughnut.adapter';

type Props = EngineRendererProps;
const adapt = adaptChartJSDoughnutProps;
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'doughnut',
    resolvedEngine: 'chartjs',
    data: {
      labels: ['Jan', 'Feb'],
      series: [{ label: 'Revenue', data: [10, 20], color: '#3155e7' }],
    } as unknown as Props['data'],
    ...overrides,
  }) as Props;

describe('adaptChartJSDoughnutProps', () => {
  it('forwards renderer options and supported styles', () => {
    const customStyles: NonNullable<Props['customStyles']> = {};
    const options: NonNullable<Props['options']> = {};
    const props = createProps({
      options,
      customStyles,
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'custom-chart',
      testId: 'chart-id',
      effect: 'elastic',
    });
    expect(adapt(props)).toMatchObject({
      options,
      rendererCustomStyles: customStyles,
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'custom-chart',
      testId: 'chart-id',
      effect: 'elastic',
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
  ] as const)('preserves the supported %s effect', (effect) => {
    expect(adapt(createProps({ effect })).effect).toBe(effect);
  });

  it('defaults unsupported or missing effects and omits optional props', () => {
    const result = adapt(createProps());
    expect(result.effect).toBe('none');
    for (const key of [
      'options',
      'colors',
      'showDownload',
      'downloadPlacement',
      'rendererCustomStyles',
      'className',
      'testId',
    ]) {
      expect(result).not.toHaveProperty(key);
    }
    expect(adapt(createProps({ effect: 'invalid' as NonNullable<Props['effect']> })).effect).toBe(
      'none',
    );
  });

  it('maps first dataset, series and legend colors', () => {
    const result = adapt(createProps({ colors: { series: ['red'], axisText: 'black' } }));
    expect(result).toMatchObject({
      labels: ['Jan', 'Feb'],
      data: [10, 20],
      series: [{ label: 'Revenue', data: [10, 20], color: '#3155e7' }],
      colors: { series: ['red'], legendText: 'black' },
    });
    expect(adapt(createProps({ colors: { axisText: 'black' } })).colors).toEqual({
      legendText: 'black',
    });
    expect(adapt(createProps({ data: { labels: [], series: [] } as Props['data'] }))).toMatchObject(
      { data: [], series: [] },
    );
  });
});
