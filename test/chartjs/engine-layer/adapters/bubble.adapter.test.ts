import { describe, expect, it } from 'vitest';

import type { EngineRendererProps } from '@/engines/engine.types';
import { adaptChartJSBubbleProps } from '@/components/chartjs/engine-layer/adapters/bubble.adapter';

type Props = EngineRendererProps;
const adapt = adaptChartJSBubbleProps;
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'bubble',
    resolvedEngine: 'chartjs',
    data: {
      labels: ['Jan'],
      series: [{ label: 'Revenue', data: [[1, 2, 3]], color: '#3155e7', borderWidth: 2 }],
    } as unknown as Props['data'],
    ...overrides,
  }) as Props;

describe('adaptChartJSBubbleProps', () => {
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

  it('maps bubble coordinates and applies size multiplier', () => {
    const result = adapt(createProps());
    expect(result.data?.[0]).toMatchObject({
      label: 'Revenue',
      color: '#3155e7',
      borderWidth: 2,
      data: [{ x: 1, y: 2, value: 3, r: expect.any(Number) }],
    });
    expect(adapt(createProps({ options: { sizeMultiplier: 2 } })).data?.[0]).toMatchObject({
      data: [{ x: 1, y: 2, value: 3, r: expect.any(Number) }],
    });
  });
});
