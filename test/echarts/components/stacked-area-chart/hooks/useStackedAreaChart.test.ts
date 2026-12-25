import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';

import { ThemeProvider } from '@wci-tech/core-ui-premium';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import { useStackedAreaChart } from '@/components/echarts/components/stacked-area-chart/hooks/useStackedAreaChart';

import type {
  StackedAreaChartHookProps,
  StackedAreaChartHookReturn,
} from '@/components/echarts/components/stacked-area-chart/StackedAreaChart.types';

const props: StackedAreaChartHookProps = {
  data: {
    labels: ['Jan'],
    series: [{ label: 'A', data: [1] }],
  },
};

describe('useStackedAreaChart', () => {
  it('starts unready, resolves mounted colors and updates wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);

    const root = createRoot(host);
    const snapshots: StackedAreaChartHookReturn[] = [];

    type HarnessProps = StackedAreaChartHookProps & {
      readonly attach: boolean;
    };

    const Harness = ({ attach, ...input }: HarnessProps) => {
      const result = useStackedAreaChart(input);

      snapshots.push(result);

      return createElement('div', {
        ref: attach
          ? (element: HTMLDivElement | null) => {
              if (element) {
                for (const key of [
                  ...CHART_COLOR_VARIABLES,
                  ...Object.values(CHART_TOKEN_VARIABLES),
                ]) {
                  element.style.setProperty(key, '#123456');
                }
              }

              (
                result.wrapperRef as {
                  current: HTMLDivElement | null;
                }
              ).current = element;
            }
          : undefined,
      });
    };

    const renderHarness = (input: HarnessProps) => {
      act(() => {
        root.render(createElement(ThemeProvider, null, createElement(Harness, input)));
      });
    };

    try {
      renderHarness({
        ...props,
        attach: false,
      });

      expect(snapshots[snapshots.length - 1]?.isReady).toBe(false);

      renderHarness({
        ...props,
        attach: true,
        customStyles: {
          wrapper: {},
        } as NonNullable<StackedAreaChartHookProps['customStyles']>,
      });

      expect(snapshots[snapshots.length - 1]?.isReady).toBe(true);

      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-appearance': 'smooth',
      });

      renderHarness({
        ...props,
        attach: true,
        appearance: 'basic',
        effect: 'bounce',
        className: 'custom',
        testId: 'custom-id',
      });

      renderHarness({
        ...props,
        attach: true,
        options: {
          animation: false,
          crosshair: true,
        },
        appearance: 'basic',
        effect: 'bounce',
        className: 'custom',
        testId: 'custom-id',
      });

      expect(snapshots[snapshots.length - 1]?.chartOptions?.animation).toBe(false);

      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-appearance': 'basic',
        'data-effect': 'bounce',
        'data-testid': 'custom-id',
        className: 'custom',
      });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
