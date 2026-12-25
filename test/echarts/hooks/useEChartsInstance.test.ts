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
import * as echarts from 'echarts';
import { useEChartsInstance } from '@/components/echarts/hooks/useEChartsInstance';
vi.mock('echarts', () => ({ init: vi.fn(), getInstanceByDom: vi.fn() }));
it.each(['new', 'existing', 'disposed', 'replacement', 'missing'])(
  'handles %s instance',
  (mode) => {
    const chart = {
      on: vi.fn(),
      off: vi.fn(),
      isDisposed: vi.fn(() => mode === 'disposed'),
      dispose: vi.fn(),
    };
    const native = chart as unknown as ECharts;
    vi.mocked(echarts.init).mockReturnValue(native);
    vi.mocked(echarts.getInstanceByDom).mockReturnValue(mode === 'new' ? undefined : native);
    const p = {
      chartRef: { current: mode === 'missing' ? null : document.createElement('div') },
      instanceRef: { current: null as ECharts | null },
      optionsVersionRef: { current: 0 },
      hasInitialAnimationRunRef: { current: true },
      isPreparingAnimationRef: { current: true },
      isEntranceAnimationRunningRef: { current: true },
      hasPendingResizeRef: { current: true },
      cancelFrames: vi.fn(),
      cancelAnimationGuard: vi.fn(),
      finishEntranceAnimation: vi.fn(),
      resizeChartNow: vi.fn(),
    };
    const unmount = mount(() => useEChartsInstance(p));
    if (mode !== 'missing') {
      expect(p.instanceRef.current).toBe(native);
      const finished = chart.on.mock.calls[0]?.[1] as () => void;
      finished();
      expect(p.finishEntranceAnimation).not.toHaveBeenCalled();
      p.isEntranceAnimationRunningRef.current = true;
      finished();
      expect(p.finishEntranceAnimation).toHaveBeenCalledOnce();
      if (mode === 'replacement') p.instanceRef.current = {} as ECharts;
    }
    unmount();
    expect(chart.dispose).toHaveBeenCalledTimes(['missing', 'disposed'].includes(mode) ? 0 : 1);
    if (mode !== 'replacement') expect(p.instanceRef.current).toBeNull();
  },
);
