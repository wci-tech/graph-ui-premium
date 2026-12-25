import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSBarProps } from '@/components/chartjs/engine-layer/adapters/bar.adapter';

type Props = EngineRendererProps;
const adapt = adaptChartJSBarProps;
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'bar',
    resolvedEngine: 'chartjs',
    data: {
      labels: ['Jan', 'Feb'],
      series: [
        { label: 'Revenue', data: [10, 20], color: '#3155e7', borderWidth: 2, borderRadius: 3 },
      ],
    } as unknown as Props['data'],
    ...overrides,
  }) as Props;

describe('adaptChartJSBarProps', () => {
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

  it('maps numeric datasets and copies input arrays', () => {
    const props = createProps();
    const result = adapt(props);
    expect(result.labels).toEqual(props.data.labels);
    expect(result.labels).not.toBe(props.data.labels);
    expect(result.data[0]).toMatchObject({
      label: 'Revenue',
      data: [10, 20],
      color: '#3155e7',
      borderWidth: 2,
      borderRadius: 3,
    });
    expect(result.data[0]?.data).not.toBe(props.data.series[0]?.data);
    expect(adapt(createProps({ data: { labels: [], series: [] } as Props['data'] })).data).toEqual(
      [],
    );
  });
});
