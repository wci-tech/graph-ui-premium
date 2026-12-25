import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useRadarChart } from '@/components/echarts/components/radar-chart/hooks/useRadarChart';
import type {
  RadarChartHookProps,
  RadarChartHookReturn,
} from '@/components/echarts/components/radar-chart/RadarChart.types';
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
const props: RadarChartHookProps = { data: { labels: ['A'], series: [{ label: 'A', data: [1] }] } };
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
    const wrapper = host.firstElementChild as HTMLDivElement;
    const canvas = wrapper.querySelector('canvas')!;
    const button = wrapper.querySelector('button')!;
    const bounds = {
      left: 10,
      top: 20,
      width: 100,
      height: 100,
      right: 110,
      bottom: 120,
      x: 10,
      y: 20,
      toJSON: () => ({}),
    };
    vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue(bounds);
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(bounds);
    const move = (target: unknown) =>
      act(() =>
        current().handlePointerMove({
          target,
          currentTarget: wrapper,
          clientX: 30,
          clientY: 40,
        } as Parameters<RadarChartHookReturn['handlePointerMove']>[0]),
      );
    move(canvas);
    expect(current().crosshairPosition.visible).toBe(true);
    move(button);
    expect(current().crosshairPosition.visible).toBe(false);
    move(null);
    move(canvas);
    act(() => current().handlePointerLeave());
    act(() => current().handlePointerLeave());
    Object.defineProperties(wrapper, {
      offsetWidth: { value: 50, configurable: true },
      offsetHeight: { value: 50, configurable: true },
    });
    move(canvas);
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ ...bounds, width: 0 });
    move(canvas);
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ ...bounds, height: 0 });
    move(canvas);
    vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue({ ...bounds, width: 0 });
    move(canvas);
    vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue({ ...bounds, height: 0 });
    move(canvas);
    button.append(canvas);
    move(canvas);
    wrapper.append(canvas);
    vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue(bounds);
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(bounds);
    move(canvas);
    render({ ...props, attach: true, options: { crosshair: false } });
    move(canvas);
    render({ ...props, attach: true, options: { crosshair: false } });
    expect(current().wrapperProps).toMatchObject({ 'data-crosshair': false });
  } finally {
    act(() => root.unmount());
    host.remove();
    spy.mockRestore();
  }
});
