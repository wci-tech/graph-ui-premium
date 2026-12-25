import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSCandlestickProps } from '@/components/chartjs/engine-layer/adapters/candlestick.adapter';

type Props = Extract<EngineRendererProps, { readonly type: 'candlestick' }>;
const adapt = adaptChartJSCandlestickProps;
const createProps = (overrides: Partial<Props> = {}): Props => ({
  type: 'candlestick',
  resolvedEngine: 'chartjs',
  data: {
    labels: ['Jan'],
    series: [
      {
        label: 'Revenue',
        data: [
          {
            t: '2026-01-01',
            o: 10,
            h: 15,
            l: 8,
            c: 12,
            v: 1000,
          },
        ],
        color: '#3155e7',
      },
    ],
  },
  ...overrides,
});

describe('adaptChartJSCandlestickProps', () => {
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

  it('maps candles and keeps labels only when lengths match', () => {
    const props = createProps();
    const result = adapt(props);

    expect(result.data).toHaveLength(1);
    expect(result.labels).toEqual(['Jan']);

    expect(adapt(createProps({ data: { ...props.data, labels: [] } }))).not.toHaveProperty(
      'labels',
    );

    expect(adapt(createProps({ colors: { up: 'green', down: 'red' } }))).toMatchObject({
      colors: {
        up: 'green',
        down: 'red',
      },
    });
  });
});
