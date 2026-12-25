import { describe, expect, it } from 'vitest';
import { adaptEChartsDoughnutProps } from '@/components/echarts/engine-layer/adapters/doughnut.adapter';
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
    type: 'doughnut',
    resolvedEngine: 'echarts',
    data: data as unknown as Props['data'],
    ...overrides,
  }) as Props;
const adapt = adaptEChartsDoughnutProps;

describe('adaptEChartsDoughnutProps', () => {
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
      series: [{ label: 'A', data: [1, 2], color: 'red' }],
    });
    expect(
      adapt(createProps({ data: { labels: [], series: [] } as unknown as Props['data'] })).data,
    ).toMatchObject({ series: [] });
  });
  it('maps palette and legend colors', () => {
    const colors = {
      series: ['red', 'blue'],
      axisText: 'black',
      tooltipBackground: 'white',
      tooltipText: 'black',
      tooltipBorder: 'gray',
    };
    const result = adapt(createProps({ colors })).colors;
    expect(result).toEqual({
      series: colors.series,
      legendText: 'black',
      tooltipBackground: 'white',
      tooltipText: 'black',
      tooltipBorder: 'gray',
    });
    expect(result?.series).not.toBe(colors.series);
    expect(adapt(createProps({ colors: { axisText: 'black' } })).colors).toEqual({
      legendText: 'black',
    });
  });
});
