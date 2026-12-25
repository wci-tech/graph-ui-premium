import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';

import { ThemeProvider } from '@wci-tech/core-ui-premium';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import { useWaterfallChart } from '@/components/chartjs/components/waterfall-chart/hooks/useWaterfallChart';

import type {
  WaterfallChartHookProps,
  WaterfallChartHookReturn,
} from '@/components/chartjs/components/waterfall-chart/WaterfallChart.types';

const props: WaterfallChartHookProps = {
  labels: ['Jan'],
  data: [10],
};

it('resolves mounted colors and updates wrapper attributes', () => {
  const host = document.createElement('div');
  document.body.append(host);

  const root = createRoot(host);
  const snapshots: WaterfallChartHookReturn[] = [];

  type Input = WaterfallChartHookProps & {
    readonly attach: boolean;
  };

  const Harness = ({ attach, ...input }: Input) => {
    const result = useWaterfallChart(input);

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

            result.wrapperRef.current = element;
          }
        : undefined,
    });
  };

  const render = (input: Input) =>
    act(() => root.render(createElement(ThemeProvider, null, createElement(Harness, input))));

  try {
    render({
      ...props,
      attach: false,
    });

    expect(snapshots[snapshots.length - 1]?.isReady).toBe(false);

    render({
      ...props,
      attach: true,
      customStyles: {
        wrapper: {},
      } as NonNullable<WaterfallChartHookProps['customStyles']>,
    });

    expect(snapshots[snapshots.length - 1]?.isReady).toBe(true);

    render({
      ...props,
      attach: true,
      options: {
        crosshair: true,
        animation: {
          duration: 0,
        },
      },
      effect: 'bounce',
      className: 'custom',
      testId: 'custom-id',
    });

    expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
      'data-effect': 'bounce',
      'data-crosshair': true,
      'data-testid': 'custom-id',
      className: 'custom',
    });
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});
