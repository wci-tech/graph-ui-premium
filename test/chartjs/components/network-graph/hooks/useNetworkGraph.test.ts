import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { useNetworkGraph } from '@/components/chartjs/components/network-graph/hooks/useNetworkGraph';
import type {
  NetworkGraphHookProps,
  NetworkGraphHookReturn,
} from '@/components/chartjs/components/network-graph/NetworkGraph.types';
vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  return { ...actual, useTheme: () => ({ theme }) };
});
const props: NetworkGraphHookProps = {
  data: {
    nodes: [
      { id: 1, label: 'A' },
      { id: 2, label: 'B', size: 20, color: '#abc' },
    ],
    edges: [
      { from: 1, to: 2 },
      { from: 2, to: 1, color: '#def' },
      { from: 3, to: 1 },
    ],
  },
};
describe('useNetworkGraph', () => {
  it('starts unready, resolves mounted colors and updates wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const snapshots: NetworkGraphHookReturn[] = [];
    const Harness = ({ attach, ...input }: NetworkGraphHookProps & { attach: boolean }) => {
      const result = useNetworkGraph(input);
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
      act(() => root.render(createElement(Harness, { ...props, attach: false })));
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(false);
      act(() =>
        root.render(
          createElement(Harness, {
            ...props,
            attach: true,
            customStyles: { wrapper: {} } as NonNullable<NetworkGraphHookProps['customStyles']>,
          }),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(true);
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-crosshair': false,
      });
      act(() =>
        root.render(
          createElement(Harness, {
            ...props,
            attach: true,
            effect: 'bounce',
            options: { crosshair: true },
            className: 'custom',
            testId: 'custom-id',
          }),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-crosshair': true,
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
