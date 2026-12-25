import { expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
const mount = (run: () => void) => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const Harness = () => {
    run();
    return null;
  };
  act(() => root.render(createElement(Harness)));
  return () => act(() => root.unmount());
};
import type { ECharts } from 'echarts';
import { useEChartsResize } from '@/components/echarts/hooks/useEChartsResize';
it.each([true, false])('handles resize with parent %s', (parent) => {
  const frames: FrameRequestCallback[] = [];
  let observeCallback: ResizeObserverCallback | undefined;
  const disconnect = vi.fn();
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: ResizeObserverCallback) {
        observeCallback = cb;
      }
      observe = vi.fn();
      disconnect = disconnect;
    },
  );
  const element = document.createElement('div');
  const wrapper = document.createElement('div');
  if (parent) wrapper.append(element);
  const rect = vi
    .spyOn(parent ? wrapper : element, 'getBoundingClientRect')
    .mockReturnValue({ width: 100.8, height: 50.9 } as DOMRect);
  const chart = { resize: vi.fn(), isDisposed: vi.fn(() => false) };
  const p = {
    chartRef: { current: element as HTMLDivElement | null },
    instanceRef: { current: chart as unknown as ECharts | null },
    isPreparingAnimationRef: { current: false },
    isEntranceAnimationRunningRef: { current: false },
    hasPendingResizeRef: { current: false },
    resizeFrameRef: { current: null as number | null },
  };
  let result!: ReturnType<typeof useEChartsResize>;
  const unmount = mount(() => {
    result = useEChartsResize(p);
  });
  const notify = (width: number, height: number) =>
    observeCallback?.(
      [{ contentRect: { width, height } } as ResizeObserverEntry],
      {} as ResizeObserver,
    );
  try {
    result.resizeChartNow();
    expect(chart.resize).toHaveBeenCalledWith({
      width: 100,
      height: 50,
      animation: { duration: 0 },
    });
    result.resizeChart();
    frames.at(-1)?.(0);
    observeCallback?.([], {} as ResizeObserver);
    notify(0, 10);
    notify(10, 0);
    notify(10, 10);
    notify(20, 20);
    frames.at(-1)?.(0);
    for (const flag of [p.isPreparingAnimationRef, p.isEntranceAnimationRunningRef]) {
      result.resizeChart();
      flag.current = true;
      frames.at(-1)?.(0);
      result.resizeChart();
      notify(10, 10);
      flag.current = false;
      notify(10, 10);
      flag.current = true;
      frames.at(-1)?.(0);
      flag.current = false;
    }
    expect(p.hasPendingResizeRef.current).toBe(true);
    rect.mockReturnValue({ width: 0, height: 10 } as DOMRect);
    result.resizeChartNow();
    rect.mockReturnValue({ width: 10, height: 0 } as DOMRect);
    result.resizeChartNow();
    chart.isDisposed.mockReturnValue(true);
    result.resizeChartNow();
    p.instanceRef.current = null;
    result.resizeChartNow();
    p.chartRef.current = null;
    result.resizeChartNow();
    window.dispatchEvent(new Event('resize'));
  } finally {
    unmount();
    vi.unstubAllGlobals();
  }
  expect(disconnect).toHaveBeenCalledOnce();
});
