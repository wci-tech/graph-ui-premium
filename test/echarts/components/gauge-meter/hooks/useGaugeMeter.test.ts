import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import type { EChartsOption } from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  GaugeMeterHookProps,
  GaugeMeterHookReturn,
} from '@/components/echarts/components/gauge-meter/GaugeMeter.types';
import { useGaugeMeter } from '@/components/echarts/components/gauge-meter/hooks/useGaugeMeter';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';
import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';

vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  return { ...actual, useTheme: () => ({ theme }) };
});
vi.mock('@/components/echarts/utils/ECharts.utils', () => ({ createEChartsOptions: vi.fn() }));
vi.mock('@/components/echarts/utils/ECharts.animation', () => ({
  applyEChartsSeriesAnimation: vi.fn((options: EChartsOption) => options),
}));

const props: GaugeMeterHookProps = { labels: ['Score'], data: [25, 75] };
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;
const generated: EChartsOption = {
  series: [
    { type: 'gauge', radius: '90%', startAngle: 180, endAngle: 0 },
    { type: 'gauge', id: 'gauge-segment-labels' },
    { type: 'bar', id: 'other' },
  ],
};

describe('useGaugeMeter', () => {
  it('resolves colors, aligns dimensions, updates native options and cleans up the resize observer', () => {
    let resize: ResizeObserverCallback | undefined;
    const disconnect = vi.fn();
    const observe = vi.fn();
    class Observer {
      constructor(callback: ResizeObserverCallback) {
        resize = callback;
      }
      observe = observe;
      disconnect = disconnect;
    }
    vi.stubGlobal('ResizeObserver', Observer);
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: GaugeMeterHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };
    const Harness = ({ attach, ...input }: GaugeMeterHookProps & { attach: boolean }) => {
      latest = useGaugeMeter(input);
      return createElement('div', { ref: attach ? latest.wrapperRef : undefined, style });
    };
    const update = (input: GaugeMeterHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };
    const series = () =>
      getResult().chartOptions?.series as unknown as {
        radius?: number | string;
        center?: unknown;
        animation?: boolean;
      }[];
    const customStyles = { wrapper: {} } as NonNullable<GaugeMeterHookProps['customStyles']>;
    try {
      vi.mocked(createEChartsOptions).mockReturnValue(generated);
      update(props, false);
      expect(getResult().isReady).toBe(false);
      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-gauge-meter-test-id',
        'data-effect': 'none',
      });
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);
      expect(getResult().definition).toMatchObject({
        value: 25,
        gaugeMeterColors: { series: CHART_COLOR_VARIABLES.map(() => '#123456') },
      });
      expect(series()?.[0]?.radius).toBeCloseTo(165.6);
      expect(series()?.[1]).toMatchObject({ radius: expect.any(Number), animation: false });
      expect(series()?.[2]).toMatchObject({ id: 'other' });
      expect(observe).toHaveBeenCalledOnce();

      act(() => resize?.([] as ResizeObserverEntry[], {} as ResizeObserver));
      act(() =>
        resize?.([{ contentRect: { width: 600 } } as ResizeObserverEntry], {} as ResizeObserver),
      );
      expect(series()?.[0]?.radius).toBeCloseTo(223.2);
      update({
        ...props,
        customStyles,
        value: 0,
        colors: { series: ['#abcdef'] },
        options: { height: '350px' },
        effect: 'bounce',
        className: 'custom',
        testId: 'custom-id',
      });
      expect(getResult().definition).toMatchObject({
        value: 0,
        gaugeMeterColors: { series: ['#abcdef'] },
      });
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
      });

      update({ ...props, customStyles, options: { height: 400, animation: false } });
      expect(getResult().chartOptions?.animation).toBe(false);
      update({ ...props, customStyles, options: { height: 'auto' } });
      expect(series()?.[0]?.radius).toBe('90%');
      update({ ...props, customStyles, options: { height: NaN } });
      expect(series()?.[0]?.radius).toBe('90%');
      update({ ...props, customStyles, options: { center: ['50%', '50%'] } });
      expect(series()?.[0]?.radius).toBe('90%');
      update({ ...props, customStyles, options: { series: { type: 'gauge', radius: '70%' } } });
      expect(series()?.[0]?.radius).toBe('70%');
      update({
        ...props,
        customStyles,
        options: { series: [{ type: 'gauge', center: ['45%', '50%'] }] },
      });
      expect(series()?.[0]?.radius).toBe('90%');

      const cases: EChartsOption[] = [
        {},
        { series: { type: 'gauge' } },
        { series: [{ type: 'bar' }] },
        { series: [{ type: 'gauge', startAngle: 90, endAngle: 0 }] },
        { series: [{ type: 'gauge', startAngle: 190, endAngle: 10 }] },
        { series: [{ type: 'gauge', radius: 80 }] },
        { series: [{ type: 'gauge', radius: '80px' }] },
        { series: [{ type: 'gauge', radius: 'bad%' }] },
        { series: [{ type: 'gauge', radius: '0%' }] },
        { series: [{ type: 'gauge', radius: '120%' }] },
        { series: [{ type: 'gauge', startAngle: 225, endAngle: -45 }] },
      ];
      cases.forEach((value) => {
        vi.mocked(createEChartsOptions).mockReturnValue(value);
        update({ ...props, customStyles, options: { height: 400 } });
        expect(getResult().isReady).toBe(true);
      });
      expect(series()?.[0]?.radius).toEqual(expect.any(Number));
      vi.mocked(createEChartsOptions).mockReturnValue(generated);
      update({ ...props, customStyles, options: { height: 400 } });
      act(() =>
        resize?.([{ contentRect: { width: 10 } } as ResizeObserverEntry], {} as ResizeObserver),
      );
      expect(series()?.[0]?.radius).toBe('90%');
      act(() =>
        resize?.([{ contentRect: { width: NaN } } as ResizeObserverEntry], {} as ResizeObserver),
      );
      expect(series()?.[0]?.radius).toBe('90%');
      expect(applyEChartsSeriesAnimation).toHaveBeenCalled();
    } finally {
      act(() => root.unmount());
      expect(disconnect).toHaveBeenCalledOnce();
      host.remove();
      width.mockRestore();
      vi.unstubAllGlobals();
    }
  });
  it('supports environments without ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    vi.mocked(createEChartsOptions).mockReturnValue(generated);
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let result: GaugeMeterHookReturn | undefined;
    const Harness = () => {
      result = useGaugeMeter(props);
      return createElement('div', { ref: result.wrapperRef, style });
    };
    try {
      act(() => root.render(createElement(Harness)));
      expect(result?.isReady).toBe(true);
      expect(result?.chartOptions?.series).toMatchObject([
        { type: 'gauge', radius: '90%' },
        { id: 'gauge-segment-labels' },
        { id: 'other' },
      ]);
    } finally {
      act(() => root.unmount());
      host.remove();
      vi.unstubAllGlobals();
    }
  });
});
