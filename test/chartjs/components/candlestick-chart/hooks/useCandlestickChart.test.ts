import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  CandlestickChartHookProps,
  CandlestickChartHookReturn,
} from '@/components/chartjs/components/candlestick-chart/CandlestickChart.types';
import { useCandlestickChart } from '@/components/chartjs/components/candlestick-chart/hooks/useCandlestickChart';
import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  return { ...actual, useTheme: () => ({ theme }) };
});

const props: CandlestickChartHookProps = {
  data: [{ t: '2026-01-01', o: 10, h: 15, l: 8, c: 12, v: 100 }],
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

      expect(getResult().processedData).toEqual({ datasets: [] });
      expect(getResult().candlestickOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'candlestick-chart-test-id',
      });
      expect(getResult().plugins).toEqual([LegendSpacingPlugin]);

      const customStyles = { wrapper: {} } as NonNullable<
        CandlestickChartHookProps['customStyles']
      >;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: ['#123456'],
      });
      expect(getResult().candlestickOptions).toMatchObject({ responsive: true });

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

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: ['#abcdef'],
      });
      expect(getResult().candlestickOptions).toMatchObject({
        interaction: { mode: 'index', intersect: false },
      });
      expect(getResult().plugins).toEqual([LegendSpacingPlugin]);
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
