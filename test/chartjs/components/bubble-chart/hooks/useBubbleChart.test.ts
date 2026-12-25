import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  BubbleChartHookProps,
  BubbleChartHookReturn,
} from '@/components/chartjs/components/bubble-chart/BubbleChart.types';
import { useBubbleChart } from '@/components/chartjs/components/bubble-chart/hooks/useBubbleChart';
import { CrosshairPlugin } from '@/components/chartjs/plugin/CrosshairPlugin';
import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

const props: BubbleChartHookProps = { data: [{ label: 'Sales', data: [{ x: 1, y: 2, r: 3 }] }] };
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useBubbleChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: BubbleChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: BubbleChartHookProps & { attach: boolean }) => {
      const result = useBubbleChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: BubbleChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().processedData).toEqual({ datasets: [] });
      expect(getResult().bubbleOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'bubble-chart-test-id',
        'data-effect': 'none',
        'data-crosshair': false,
      });
      expect(getResult().plugins).toEqual([CrosshairPlugin, LegendSpacingPlugin]);

      const customStyles = { wrapper: {} } as NonNullable<BubbleChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: 'rgba(18, 52, 86, 0.53)',
      });
      expect(getResult().bubbleOptions).toMatchObject({ responsive: true });

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          BubbleChartHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-bubble',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: { sizeMultiplier: 7, boldLabels: true, boldLegends: true, crosshair: true },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-bubble',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
        'data-crosshair': true,
      });

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: 'rgba(171, 205, 239, 0.53)',
      });
      expect(getResult().bubbleOptions).toMatchObject({
        interaction: { mode: 'nearest', intersect: false },
      });
      expect(getResult().plugins).toEqual([CrosshairPlugin, LegendSpacingPlugin]);
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
