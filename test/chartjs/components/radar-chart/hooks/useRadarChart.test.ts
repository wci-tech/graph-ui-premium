import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useRadarChart } from '@/components/chartjs/components/radar-chart/hooks/useRadarChart';
import type {
  RadarChartHookProps,
  RadarChartHookReturn,
} from '@/components/chartjs/components/radar-chart/RadarChart.types';
vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  const contrast = () => 'white';
  return { ...actual, useTheme: () => ({ theme }), useAccessibleTextColor: () => contrast };
});
const colors = {
  series: ['red'],
  axisText: 'black',
  axisLine: 'white',
  grid: 'black',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
const props: RadarChartHookProps = { labels: ['A'], data: [{ label: 'A', data: [1] }] };
it('handles readiness, updates and crosshair', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let result: RadarChartHookReturn | undefined;
  const Harness = ({ attach, ...input }: RadarChartHookProps & { attach: boolean }) => {
    result = useRadarChart(input);
    return createElement(
      'div',
      { ref: attach ? result.wrapperRef : undefined },
      createElement('canvas'),
      createElement('button', {}, 'Download'),
    );
  };
  const current = () => {
    if (!result) throw new Error('Missing hook result');
    return result;
  };
  const render = (input: RadarChartHookProps & { attach: boolean }) =>
    act(() => root.render(createElement(Harness, input)));
  const spy = vi
    .spyOn(globalThis, 'getComputedStyle')
    .mockReturnValue({ getPropertyValue: () => '#123456' } as unknown as CSSStyleDeclaration);
  const canvasSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  try {
    render({ ...props, attach: false });
    expect(current().isReady).toBe(false);
    render({
      ...props,
      attach: true,
      customStyles: { wrapper: {} } as NonNullable<RadarChartHookProps['customStyles']>,
    });
    expect(current().isReady).toBe(true);
    render({
      ...props,
      attach: true,
      colors,
      options: { crosshair: true },
      effect: 'bounce',
      className: 'custom',
      testId: 'custom',
    });
    expect(current().wrapperProps).toMatchObject({
      'data-crosshair': true,
      'data-effect': 'bounce',
    });
    render({
      ...props,
      attach: true,
      options: { crosshair: true, events: [] } as RadarChartHookProps['options'] & {},
    });
    expect(current().wrapperProps).toMatchObject({ 'data-crosshair': false });
    render({
      ...props,
      attach: true,
      options: { crosshair: true, events: ['mousemove'] } as NonNullable<
        RadarChartHookProps['options']
      >,
    });
    render({ ...props, attach: true, options: { crosshair: false } });
    expect(current().wrapperProps).toMatchObject({ 'data-crosshair': false });
  } finally {
    act(() => root.unmount());
    host.remove();
    spy.mockRestore();
    canvasSpy.mockRestore();
  }
});
