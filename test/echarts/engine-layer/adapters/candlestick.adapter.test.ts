import { describe, expect, it } from 'vitest';
import { adaptEChartsCandlestickProps } from '@/components/echarts/engine-layer/adapters/candlestick.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

type Props = Extract<EngineRendererProps, { readonly type: 'candlestick' }>;
const series = {
  label: 'A',
  data: [{ t: '2026-01-01', o: 10, h: 15, l: 8, c: 12, v: 100 }],
  color: 'red',
  pointColor: 'blue',
  pointRadius: 3,
  borderWidth: 2,
  borderRadius: 4,
};
const data = { labels: ['Jan'], series: [series] };
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'candlestick',
    resolvedEngine: 'echarts',
    data: data as unknown as Props['data'],
    ...overrides,
  }) as Props;
const adapt = adaptEChartsCandlestickProps;

describe('adaptEChartsCandlestickProps', () => {
  it.each([
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('maps effect %s', (effect) => {
    expect(adapt(createProps({ effect })).effect).toBe(effect);
  });
  it('defaults missing and unsupported effects and omits optional props', () => {
    const result = adapt(createProps());
    expect(result.effect).toBe('none');
    expect(adapt(createProps({ effect: 'invalid' } as unknown as Partial<Props>)).effect).toBe(
      'none',
    );
    for (const key of [
      'colors',
      'options',
      'showDownload',
      'downloadPlacement',
      'rendererCustomStyles',
      'className',
      'testId',
    ]) {
      expect(result).not.toHaveProperty(key);
    }
  });
  it('forwards shared properties', () => {
    const props = createProps({
      colors: {},
      options: {},
      customStyles: {},
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'chart',
      testId: 'chart-test',
    } as Partial<Props>);
    expect(adapt(props)).toMatchObject({
      colors: {},
      options: {},
      rendererCustomStyles: {},
      showDownload: false,
      downloadPlacement: 'top-right',
      className: 'chart',
      testId: 'chart-test',
    });
  });
  it('keeps matching labels and maps candle timestamps when labels differ', () => {
    expect(adapt(createProps()).data).toEqual({ labels: ['Jan'], series: series.data });
    const points = ['2026-01-01', 123, new Date('2026-01-02T00:00:00Z'), new Date(NaN)].map(
      (t) => ({ ...series.data[0], t }),
    );
    const input = {
      labels: [],
      series: [{ label: 'A', data: points }],
    } as unknown as Props['data'];
    expect(adapt(createProps({ data: input })).data).toMatchObject({
      labels: ['2026-01-01', '123', '2026-01-02T00:00:00.000Z', 'Invalid Date'],
      series: points,
    });
  });
  it('maps candlestick colors', () => {
    const colors = {
      up: 'green',
      down: 'red',
      unchanged: 'gray',
      volumeUp: 'green',
      volumeDown: 'red',
      axisText: 'black',
      axisLine: 'gray',
      grid: 'gray',
      crosshair: 'blue',
      crosshairLabelBackground: 'black',
      crosshairLabelText: 'white',
      tooltipBackground: 'white',
      tooltipText: 'black',
      tooltipBorder: 'gray',
    };
    expect(adapt(createProps({ colors })).colors).toEqual(colors);
  });
});
