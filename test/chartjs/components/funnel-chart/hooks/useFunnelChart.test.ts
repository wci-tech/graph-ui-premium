import { ThemeProvider } from '@wci-tech/core-ui-premium';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { useFunnelChart } from '@/components/chartjs/components/funnel-chart/hooks/useFunnelChart';
import type {
  FunnelChartHookProps,
  FunnelChartHookReturn,
} from '@/components/chartjs/components/funnel-chart/FunnelChart.types';
const props: FunnelChartHookProps = { labels: ['Jan'], data: [1] };
describe('useFunnelChart', () => {
  it('starts unready, resolves mounted colors and updates wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const snapshots: FunnelChartHookReturn[] = [];
    const Harness = ({ attach, ...input }: FunnelChartHookProps & { attach: boolean }) => {
      const result = useFunnelChart(input);
      snapshots.push(result);
      return createElement('div', {
        ref: attach
          ? (element: HTMLDivElement | null) => {
              if (element)
                for (const key of [
                  ...CHART_COLOR_VARIABLES,
                  ...Object.values(CHART_TOKEN_VARIABLES),
                ])
                  element.style.setProperty(key, '#123456');
              (result.wrapperRef as { current: HTMLDivElement | null }).current = element;
            }
          : undefined,
      });
    };
    try {
      act(() =>
        root.render(
          createElement(ThemeProvider, null, createElement(Harness, { ...props, attach: false })),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(false);
      act(() =>
        root.render(
          createElement(
            ThemeProvider,
            null,
            createElement(Harness, {
              ...props,
              attach: true,
              customStyles: { wrapper: {} } as NonNullable<FunnelChartHookProps['customStyles']>,
            }),
          ),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(true);
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-effect': 'none',
      });
      act(() =>
        root.render(
          createElement(
            ThemeProvider,
            null,
            createElement(Harness, {
              ...props,
              attach: true,
              effect: 'bounce',
              className: 'custom',
              testId: 'custom-id',
            }),
          ),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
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
