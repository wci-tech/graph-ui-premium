import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useECharts } from '@/components/echarts/hooks/useECharts';
import { useEChartsInstance } from '@/components/echarts/hooks/useEChartsInstance';
import { useEChartsOptions } from '@/components/echarts/hooks/useEChartsOptions';
import { useEChartsResize } from '@/components/echarts/hooks/useEChartsResize';
import { DEFAULT_ECHARTS_EXPORT_FILE_NAME } from '@/components/echarts/utils/ECharts.constants';
import { useEChartsDownload } from '@/hooks/useEChartsDownload';

const mocks = vi.hoisted(() => ({
  resizeChart: vi.fn(),
  resizeChartNow: vi.fn(),
  handleDownload: vi.fn(),
}));

vi.mock('@/components/echarts/hooks/useEChartsInstance', () => ({
  useEChartsInstance: vi.fn(),
}));

vi.mock('@/components/echarts/hooks/useEChartsOptions', () => ({
  useEChartsOptions: vi.fn(),
}));

vi.mock('@/components/echarts/hooks/useEChartsResize', () => ({
  useEChartsResize: vi.fn(() => ({
    resizeChart: mocks.resizeChart,
    resizeChartNow: mocks.resizeChartNow,
  })),
}));

vi.mock('@/hooks/useEChartsDownload', () => ({
  useEChartsDownload: vi.fn(() => ({
    handleDownload: mocks.handleDownload,
  })),
}));

type HookParams = Parameters<typeof useECharts>[0];

type HookResult = ReturnType<typeof useECharts>;

const mount = (params: HookParams = {} as HookParams) => {
  const host = document.createElement('div');
  const root = createRoot(host);

  const results: HookResult[] = [];

  const Harness = () => {
    results.push(useECharts(params));

    return null;
  };

  act(() => {
    root.render(createElement(Harness));
  });

  const result = results.at(-1);

  const options = vi.mocked(useEChartsOptions).mock.calls.at(-1)?.[0];

  const instance = vi.mocked(useEChartsInstance).mock.calls.at(-1)?.[0];

  const resize = vi.mocked(useEChartsResize).mock.calls.at(-1)?.[0];

  if (!result || !options || !instance || !resize) {
    act(() => root.unmount());

    throw new Error('Missing hook arguments');
  }

  return {
    result,
    options,
    instance,
    resize,
    unmount: () => {
      act(() => root.unmount());
    },
  };
};

describe('useECharts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('coordinates the renderer with custom options', () => {
    const harness = mount({
      chartId: 'custom',
      options: {
        height: 300,
        chartBackground: 'red',
        animation: false,
      },
    });

    const { result, options, instance, resize, unmount } = harness;

    try {
      expect(options.nativeOptions).toEqual({
        animation: false,
      });

      expect(options.chartId).toBe('custom');
      expect(instance.chartId).toBe('custom');

      expect(useEChartsDownload).toHaveBeenCalledWith(instance.instanceRef, 'echarts', {
        fileName: 'custom',
        backgroundColor: 'red',
      });

      expect(result.chartRef).toBe(instance.chartRef);
      expect(result.chartRef).toBe(resize.chartRef);
      expect(result.handleDownload).toBe(mocks.handleDownload);

      expect(options.instanceRef).toBe(instance.instanceRef);
      expect(resize.instanceRef).toBe(instance.instanceRef);

      expect(options.resizeChart).toBe(mocks.resizeChart);
      expect(options.resizeChartNow).toBe(mocks.resizeChartNow);
      expect(instance.resizeChartNow).toBe(mocks.resizeChartNow);

      expect(options.cancelFrames).toBe(instance.cancelFrames);

      expect(options.cancelAnimationGuard).toBe(instance.cancelAnimationGuard);

      expect(options.finishEntranceAnimation).toBe(instance.finishEntranceAnimation);
    } finally {
      unmount();
    }
  });

  it('coordinates the renderer without options', () => {
    const { result, options, instance, unmount } = mount();

    try {
      expect(options.nativeOptions).toBeUndefined();
      expect(options.chartId).toBeUndefined();
      expect(instance.chartId).toBeUndefined();

      expect(useEChartsDownload).toHaveBeenCalledWith(instance.instanceRef, 'echarts', {
        fileName: DEFAULT_ECHARTS_EXPORT_FILE_NAME,
      });

      expect(result.chartRef.current).toBeNull();
      expect(result.handleDownload).toBe(mocks.handleDownload);
    } finally {
      unmount();
    }
  });

  it('handles options without a custom chart background', () => {
    const { options, instance, unmount } = mount({
      options: {
        animation: true,
      },
    });

    try {
      expect(options.nativeOptions).toEqual({
        animation: true,
      });

      expect(useEChartsDownload).toHaveBeenCalledWith(instance.instanceRef, 'echarts', {
        fileName: DEFAULT_ECHARTS_EXPORT_FILE_NAME,
      });
    } finally {
      unmount();
    }
  });

  it('does not cancel frames when no frames are pending', () => {
    const cancelAnimationFrameMock = vi.fn();

    vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrameMock);

    const { options, resize, unmount } = mount();

    try {
      expect(options.firstFrameRef.current).toBeNull();
      expect(options.secondFrameRef.current).toBeNull();
      expect(resize.resizeFrameRef.current).toBeNull();

      options.cancelFrames();

      expect(cancelAnimationFrameMock).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('cancels all pending animation and resize frames', () => {
    const cancelAnimationFrameMock = vi.fn();

    vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrameMock);

    const { options, resize, unmount } = mount();

    try {
      options.firstFrameRef.current = 1;
      options.secondFrameRef.current = 2;
      resize.resizeFrameRef.current = 3;

      options.cancelFrames();

      expect(cancelAnimationFrameMock).toHaveBeenCalledTimes(3);

      expect(cancelAnimationFrameMock).toHaveBeenNthCalledWith(1, 1);

      expect(cancelAnimationFrameMock).toHaveBeenNthCalledWith(2, 2);

      expect(cancelAnimationFrameMock).toHaveBeenNthCalledWith(3, 3);

      expect(options.firstFrameRef.current).toBeNull();
      expect(options.secondFrameRef.current).toBeNull();
      expect(resize.resizeFrameRef.current).toBeNull();

      options.cancelFrames();

      expect(cancelAnimationFrameMock).toHaveBeenCalledTimes(3);
    } finally {
      unmount();
    }
  });

  it('does not cancel an inactive animation guard', () => {
    const { options, unmount } = mount();

    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

    try {
      expect(options.animationGuardTimeoutRef.current).toBeNull();

      options.cancelAnimationGuard();

      expect(clearTimeoutSpy).not.toHaveBeenCalled();
      expect(options.animationGuardTimeoutRef.current).toBeNull();
    } finally {
      unmount();
    }
  });

  it('cancels an active animation guard', () => {
    const { options, unmount } = mount();

    const callback = vi.fn();

    const timeout = setTimeout(callback, 1000) as unknown as NonNullable<
      typeof options.animationGuardTimeoutRef.current
    >;

    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

    try {
      options.animationGuardTimeoutRef.current = timeout;

      options.cancelAnimationGuard();

      expect(clearTimeoutSpy).toHaveBeenCalledWith(timeout);
      expect(options.animationGuardTimeoutRef.current).toBeNull();

      vi.advanceTimersByTime(1000);

      expect(callback).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('does not finish an inactive entrance animation', () => {
    const { options, unmount } = mount();

    try {
      options.isEntranceAnimationRunningRef.current = false;
      options.isPreparingAnimationRef.current = true;
      options.hasPendingResizeRef.current = true;

      options.finishEntranceAnimation();

      expect(options.isEntranceAnimationRunningRef.current).toBe(false);

      expect(options.isPreparingAnimationRef.current).toBe(true);

      expect(options.hasPendingResizeRef.current).toBe(true);

      expect(mocks.resizeChart).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('finishes the entrance animation and applies pending resize', () => {
    const { options, unmount } = mount();

    const callback = vi.fn();

    const timeout = setTimeout(callback, 1000) as unknown as NonNullable<
      typeof options.animationGuardTimeoutRef.current
    >;

    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

    try {
      options.isEntranceAnimationRunningRef.current = true;
      options.isPreparingAnimationRef.current = true;
      options.hasPendingResizeRef.current = true;
      options.animationGuardTimeoutRef.current = timeout;

      options.finishEntranceAnimation();

      expect(options.isEntranceAnimationRunningRef.current).toBe(false);

      expect(options.isPreparingAnimationRef.current).toBe(false);

      expect(options.hasPendingResizeRef.current).toBe(false);

      expect(options.animationGuardTimeoutRef.current).toBeNull();

      expect(clearTimeoutSpy).toHaveBeenCalledWith(timeout);

      expect(mocks.resizeChart).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(1000);

      expect(callback).not.toHaveBeenCalled();

      options.finishEntranceAnimation();

      expect(mocks.resizeChart).toHaveBeenCalledTimes(1);
    } finally {
      unmount();
    }
  });

  it('finishes the entrance animation without an active guard', () => {
    const { options, unmount } = mount();

    try {
      options.isEntranceAnimationRunningRef.current = true;
      options.isPreparingAnimationRef.current = false;
      options.hasPendingResizeRef.current = false;

      options.finishEntranceAnimation();

      expect(options.isEntranceAnimationRunningRef.current).toBe(false);

      expect(options.isPreparingAnimationRef.current).toBe(false);

      expect(options.hasPendingResizeRef.current).toBe(false);

      expect(options.animationGuardTimeoutRef.current).toBeNull();

      expect(mocks.resizeChart).toHaveBeenCalledTimes(1);
    } finally {
      unmount();
    }
  });
});
