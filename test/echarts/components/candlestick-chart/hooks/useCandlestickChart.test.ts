import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  CandlestickChartHookProps,
  CandlestickChartHookReturn,
} from '@/components/echarts/components/candlestick-chart/CandlestickChart.types';
import { useCandlestickChart } from '@/components/echarts/components/candlestick-chart/hooks/useCandlestickChart';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';
import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';

vi.mock('@/components/echarts/utils/ECharts.utils', () => ({
  createEChartsOptions: vi.fn(() => ({ animation: true })),
}));
vi.mock('@/components/echarts/utils/ECharts.animation', () => ({
  applyEChartsSeriesAnimation: vi.fn((options: unknown) => options),
}));

vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  return { ...actual, useTheme: () => ({ theme }) };
});

const props: CandlestickChartHookProps = {
  data: { labels: ['A'], series: [{ t: '2026-01-01', o: 10, h: 15, l: 8, c: 12, v: 100 }] },
};
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useCandlestickChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: CandlestickChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: CandlestickChartHookProps & { attach: boolean }) => {
      const result = useCandlestickChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: CandlestickChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-candlestick-chart-test-id',
        'data-effect': 'none',
      });

      const customStyles = { wrapper: {} } as NonNullable<
        CandlestickChartHookProps['customStyles']
      >;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().definition).toMatchObject({
        labels: ['A'],
        candlestickChartColors: { up: '#123456' },
      });
      expect(getResult().chartOptions).toMatchObject({ animation: true });
      expect(createEChartsOptions).toHaveBeenCalledWith(getResult().definition);
      expect(applyEChartsSeriesAnimation).toHaveBeenCalledWith({ animation: true }, undefined);

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          CandlestickChartHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-candlestick',
        testId: 'custom-id',
        colors: { up: '#abcdef' },
        options: { timeUnit: 'month', boldLabels: true, boldLegends: true, crosshair: true },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-candlestick',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
      });

      expect(getResult().definition).toMatchObject({
        timeUnit: 'month',
        candlestickChartColors: { up: '#abcdef' },
      });
      expect(getResult().chartOptions).toMatchObject({ tooltip: { trigger: 'axis' } });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
