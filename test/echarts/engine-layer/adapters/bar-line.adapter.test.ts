import { describe, expect, it } from 'vitest';
import { adaptEChartsBarLineProps } from '@/components/echarts/engine-layer/adapters/bar-line.adapter';
import type { EngineRendererProps } from '@/engines/engine.types';

type Props = EngineRendererProps;
const series = {
  label: 'A',
  data: [1, 2],
  color: 'red',
  pointColor: 'blue',
  pointRadius: 3,
  borderWidth: 2,
  borderRadius: 4,
};
const data = { labels: ['Jan', 'Feb'], series: [series] };
const createProps = (overrides: Partial<Props> = {}): Props =>
  ({
    type: 'bar-line',
    resolvedEngine: 'echarts',
    data: data as unknown as Props['data'],
    ...overrides,
  }) as Props;
const adapt = adaptEChartsBarLineProps;

describe('adaptEChartsBarLineProps', () => {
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
  it('maps series and empty data', () => {
    expect(adapt(createProps()).data).toMatchObject({
      labels: ['Jan', 'Feb'],
      series: [
        {
          label: 'A',
          data: [1, 2],
          color: 'red',
          type: 'bar',
          pointRadius: 3,
          borderWidth: 2,
          borderRadius: 4,
        },
      ],
    });
    expect(
      adapt(createProps({ data: { labels: [], series: [] } as unknown as Props['data'] })).data,
    ).toMatchObject({ series: [] });
  });
  it.each([
    ['solid', 'smooth'],
    ['basic', 'basic'],
    ['smooth', 'smooth'],
    ['invalid', undefined],
  ] as const)('maps appearance %s', (appearance, expected) => {
    expect(adapt(createProps({ appearance } as unknown as Partial<Props>)).appearance).toBe(
      expected,
    );
  });
  it('maps subsequent series to lines and extracts trend points', () => {
    const input = {
      ...data,
      series: [series, { ...series, label: 'B' }],
    } as unknown as Props['data'];
    expect(adapt(createProps({ data: input })).data).toMatchObject({
      series: [{ type: 'bar' }, { type: 'line' }],
    });
    for (const showTrendPoints of [true, false]) {
      const result = adapt(createProps({ options: { showTrendPoints } } as Partial<Props>));
      expect(result.showTrendPoints).toBe(showTrendPoints);
      expect(result.options).not.toHaveProperty('showTrendPoints');
    }
    expect(
      adapt(createProps({ options: { showTrendPoints: 'invalid' } } as unknown as Partial<Props>))
        .showTrendPoints,
    ).toBeUndefined();
  });
});
