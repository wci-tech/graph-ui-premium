import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { useNetworkGraph } from '@/components/echarts/components/network-graph/hooks/useNetworkGraph';
import type {
  NetworkGraphHookProps,
  NetworkGraphHookReturn,
} from '@/components/echarts/components/network-graph/NetworkGraph.types';
vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  return { ...actual, useTheme: () => ({ theme }) };
});
const props: NetworkGraphHookProps = {
  data: {
    series: [
      {
        nodes: [{ name: 'A' }, { id: 2, name: 'B', value: 4, symbolSize: 20, color: '#abc' }],
        links: [
          { source: 1, target: 2 },
          { source: 2, target: 1, value: 3, color: '#def' },
        ],
      },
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

type MoveEvent = Parameters<NetworkGraphHookReturn['handlePointerMove']>[0];

it('handles pointer surfaces, scaling, invalid bounds and crosshair reset', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const snapshots: NetworkGraphHookReturn[] = [];
  const Harness = ({ enabled }: { enabled: boolean }) => {
    snapshots.push(useNetworkGraph({ ...props, options: { crosshair: enabled } }));
    return null;
  };
  const latest = () => snapshots[snapshots.length - 1]!;
  const wrapper = document.createElement('div');
  const canvas = document.createElement('canvas');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const button = document.createElement('button');
  const popover = document.createElement('div');
  popover.setAttribute('data-testid', 'chart-download-popover');
  wrapper.append(canvas, svg, button, popover);
  const blocked = document.createElement('canvas');
  button.append(blocked);
  const download = document.createElement('canvas');
  popover.append(download);
  const rect = (width: number, height: number) => ({
    x: 10,
    y: 20,
    left: 10,
    top: 20,
    right: 10 + width,
    bottom: 20 + height,
    width,
    height,
    toJSON: () => ({}),
  });
  const bounds = vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue(rect(200, 100));
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(rect(100, 50));
  Object.defineProperties(wrapper, {
    offsetWidth: { configurable: true, value: 100 },
    offsetHeight: { configurable: true, value: 50 },
  });
  const move = (target: EventTarget) =>
    act(() =>
      latest().handlePointerMove({
        target,
        currentTarget: wrapper,
        clientX: 50,
        clientY: 60,
      } as unknown as MoveEvent),
    );
  try {
    act(() => root.render(createElement(Harness, { enabled: false })));
    move(canvas);
    expect(latest().crosshair.visible).toBe(false);
    act(() => root.render(createElement(Harness, { enabled: true })));
    move(canvas);
    expect(latest().crosshair).toMatchObject({
      x: 20,
      y: 20,
      width: 50,
      height: 25,
      visible: true,
    });
    for (const target of [wrapper, document.createTextNode('text'), blocked, download]) {
      move(canvas);
      move(target);
      expect(latest().crosshair.visible).toBe(false);
    }
    move(svg);
    expect(latest().crosshair.visible).toBe(true);
    act(() => latest().handlePointerLeave());
    act(() => latest().handlePointerLeave());
    expect(latest().crosshair.visible).toBe(false);
    bounds.mockReturnValue(rect(0, 100));
    move(canvas);
    expect(latest().crosshair.visible).toBe(false);
    bounds.mockReturnValue(rect(200, 0));
    move(canvas);
    expect(latest().crosshair.visible).toBe(false);
    Object.defineProperties(wrapper, { offsetWidth: { value: 0 }, offsetHeight: { value: 0 } });
    bounds.mockReturnValue(rect(200, 100));
    move(canvas);
    expect(latest().crosshair).toMatchObject({ x: 40, y: 40, visible: true });
    bounds.mockReturnValue(rect(0, 100));
    move(canvas);
    bounds.mockReturnValue(rect(200, 0));
    move(canvas);
    act(() => root.render(createElement(Harness, { enabled: false })));
    expect(latest().crosshair.visible).toBe(false);
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});
