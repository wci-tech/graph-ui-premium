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
import type { ECharts, EChartsOption } from 'echarts';
import { useEChartsOptions } from '@/components/echarts/hooks/useEChartsOptions';
it.each([
  'normal',
  'missing',
  'disposed',
  'no-options',
  'update',
  'error',
  'cleanup',
  ...Array.from({ length: 4 }, (_, i) => `stale-${i}`),
  ...Array.from({ length: 4 }, (_, i) => `disposed-${i}`),
])('handles %s', (mode) => {
  vi.useFakeTimers();
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  const chart = { isDisposed: vi.fn(() => mode === 'disposed'), setOption: vi.fn() };
  if (mode === 'error')
    chart.setOption.mockImplementation(() => {
      throw Error('render');
    });
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const p = {
    ...(mode === 'no-options' ? {} : { nativeOptions: { series: [] } as EChartsOption }),
    instanceRef: { current: mode === 'missing' ? null : (chart as unknown as ECharts) },
    hasInitialAnimationRunRef: { current: ['update', 'error'].includes(mode) },
    isPreparingAnimationRef: { current: false },
    isEntranceAnimationRunningRef: { current: false },
    hasPendingResizeRef: { current: false },
    optionsVersionRef: { current: 0 },
    firstFrameRef: { current: null as number | null },
    secondFrameRef: { current: null as number | null },
    animationGuardTimeoutRef: { current: null as ReturnType<typeof setTimeout> | null },
    cancelFrames: vi.fn(),
    cancelAnimationGuard: vi.fn(),
    finishEntranceAnimation: vi.fn(),
    resizeChart: vi.fn(),
    resizeChartNow: vi.fn(),
  };
  const unmount = mount(() => useEChartsOptions(p));
  try {
    if (mode !== 'cleanup')
      for (let i = 0; i < frames.length; i++) {
        if (mode === `stale-${i}`) p.optionsVersionRef.current++;
        if (mode === `disposed-${i}`) chart.isDisposed.mockReturnValue(true);
        frames[i]?.(0);
      }
    vi.runAllTimers();
    if (mode === 'normal') {
      expect(chart.setOption).toHaveBeenCalledTimes(2);
      expect(p.finishEntranceAnimation).toHaveBeenCalledOnce();
    }
    if (mode === 'update') expect(p.resizeChart).toHaveBeenCalledOnce();
    if (mode === 'error')
      expect(error).toHaveBeenCalledWith('ECharts Render Error:', expect.any(Error));
  } finally {
    unmount();
    error.mockRestore();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
