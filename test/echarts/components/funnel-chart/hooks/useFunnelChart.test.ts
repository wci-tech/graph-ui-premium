import { ThemeProvider } from '@wci-tech/core-ui-premium';
import { act, createElement } from 'react';
import type { PointerEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { useFunnelChart } from '@/components/echarts/components/funnel-chart/hooks/useFunnelChart';
import type {
  FunnelChartHookProps,
  FunnelChartHookReturn,
} from '@/components/echarts/components/funnel-chart/FunnelChart.types';

type HarnessProps = FunnelChartHookProps & {
  readonly attach: boolean;
};

type Options = NonNullable<FunnelChartHookProps['options']>;

const props: FunnelChartHookProps = {
  data: {
    labels: ['Jan'],
    series: [{ label: 'A', data: [1] }],
  },
};

const defaultCrosshair = {
  x: 0,
  y: 0,
  visible: false,
};

const createHarness = () => {
  const host = document.createElement('div');
  document.body.append(host);

  const root = createRoot(host);
  const snapshots: FunnelChartHookReturn[] = [];

  const Harness = ({ attach, ...input }: HarnessProps) => {
    const result = useFunnelChart(input);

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

  const render = (input: Partial<HarnessProps> = {}) => {
    act(() => {
      root.render(
        createElement(
          ThemeProvider,
          null,
          createElement(Harness, {
            ...props,
            attach: true,
            ...input,
          }),
        ),
      );
    });
  };

  const current = (): FunnelChartHookReturn => {
    const result = snapshots[snapshots.length - 1];

    if (!result) {
      throw new Error('FunnelChart hook has not rendered');
    }

    return result;
  };

  const cleanup = () => {
    act(() => root.unmount());
    host.remove();
  };

  return {
    render,
    current,
    cleanup,
  };
};

const createPointerEvent = (clientX = 80, clientY = 100) => {
  const element = document.createElement('div');

  const getBoundingClientRect = vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    x: 20,
    y: 30,
    left: 20,
    top: 30,
    right: 320,
    bottom: 230,
    width: 300,
    height: 200,
    toJSON: () => ({}),
  });

  const event = {
    currentTarget: element,
    clientX,
    clientY,
  } as unknown as PointerEvent<HTMLDivElement>;

  return {
    event,
    getBoundingClientRect,
  };
};

describe('useFunnelChart', () => {
  it('starts unready and resolves mounted colors and chart options', () => {
    const { render, current, cleanup } = createHarness();

    try {
      render({ attach: false });

      expect(current().isReady).toBe(false);
      expect(current().definition).toBeUndefined();
      expect(current().chartOptions).toBeUndefined();
      expect(current().wrapperRef.current).toBeNull();
      expect(current().crosshair).toEqual(defaultCrosshair);
      expect(current().crosshairEnabled).toBe(false);

      expect(current().wrapperProps).toMatchObject({
        'data-testid': 'echarts-funnel-chart-test-id',
        'data-effect': 'none',
        'data-crosshair': false,
      });

      render({
        attach: true,
        customStyles: {
          wrapper: {},
        } as NonNullable<FunnelChartHookProps['customStyles']>,
      });

      expect(current().isReady).toBe(true);
      expect(current().wrapperRef.current).toBeInstanceOf(HTMLDivElement);
      expect(current().definition).toBeDefined();
      expect(current().chartOptions).toBeDefined();

      expect(current().definition).toMatchObject({
        labels: ['Jan'],
        series: [
          {
            label: 'A',
            data: [1],
          },
        ],
      });

      expect(current().chartOptions).toMatchObject({
        series: [
          {
            type: 'funnel',
          },
        ],
      });
    } finally {
      cleanup();
    }
  });

  it('updates wrapper attributes, colors and renderer styles', () => {
    const { render, current, cleanup } = createHarness();

    try {
      render();

      expect(current().isReady).toBe(true);

      render({
        effect: 'bounce',
        className: 'custom',
        testId: 'custom-id',
        colors: {
          series: ['red'],
          axisText: 'blue',
        },
        rendererCustomStyles: {
          container: {},
        } as NonNullable<FunnelChartHookProps['rendererCustomStyles']>,
      });

      expect(current().isReady).toBe(true);

      expect(current().wrapperProps).toMatchObject({
        'data-effect': 'bounce',
        'data-testid': 'custom-id',
        'data-crosshair': false,
        className: 'custom',
      });

      expect(current().definition?.funnelChartColors).toMatchObject({
        series: ['red'],
        axisText: 'blue',
      });

      expect(current().chartOptions).toMatchObject({
        color: ['red'],
      });
    } finally {
      cleanup();
    }
  });

  it('returns merged options without animation when animation is disabled', () => {
    const { render, current, cleanup } = createHarness();

    try {
      render({
        options: {
          animation: false,
          horizontal: true,
          showLegend: false,
        },
      });

      expect(current().isReady).toBe(true);
      expect(current().chartOptions?.animation).toBe(false);

      expect(current().chartOptions).toMatchObject({
        animation: false,
        legend: {
          show: false,
        },
        series: [
          {
            orient: 'horizontal',
          },
        ],
      });
    } finally {
      cleanup();
    }
  });

  it('applies animation when animation is enabled', () => {
    const { render, current, cleanup } = createHarness();

    try {
      render({
        options: {
          animation: true,
          animationDuration: 500,
        },
      });

      expect(current().isReady).toBe(true);

      expect(current().chartOptions).toMatchObject({
        animation: true,
        animationDuration: 500,
      });
    } finally {
      cleanup();
    }
  });

  it('ignores pointer movement when crosshair is disabled', () => {
    const { render, current, cleanup } = createHarness();
    const { event, getBoundingClientRect } = createPointerEvent();

    try {
      render({
        options: {
          crosshair: false,
        },
      });

      expect(current().crosshairEnabled).toBe(false);
      expect(current().crosshair).toEqual(defaultCrosshair);

      act(() => {
        current().handlePointerMove(event);
      });

      expect(getBoundingClientRect).not.toHaveBeenCalled();
      expect(current().crosshair).toEqual(defaultCrosshair);

      act(() => {
        current().handlePointerLeave();
      });

      expect(current().crosshair).toEqual(defaultCrosshair);
    } finally {
      getBoundingClientRect.mockRestore();
      cleanup();
    }
  });

  it('tracks pointer coordinates and hides crosshair on pointer leave', () => {
    const { render, current, cleanup } = createHarness();
    const { event, getBoundingClientRect } = createPointerEvent();

    try {
      render({
        options: {
          crosshair: true,
        },
      });

      expect(current().crosshairEnabled).toBe(true);

      expect(current().wrapperProps).toMatchObject({
        'data-crosshair': true,
      });

      expect(current().crosshair).toEqual(defaultCrosshair);

      act(() => {
        current().handlePointerMove(event);
      });

      expect(getBoundingClientRect).toHaveBeenCalledTimes(1);

      expect(current().crosshair).toEqual({
        x: 60,
        y: 70,
        visible: true,
      });

      act(() => {
        current().handlePointerLeave();
      });

      expect(current().crosshair).toEqual({
        x: 60,
        y: 70,
        visible: false,
      });

      act(() => {
        current().handlePointerMove(event);
      });

      expect(current().crosshair).toEqual({
        x: 60,
        y: 70,
        visible: true,
      });
    } finally {
      getBoundingClientRect.mockRestore();
      cleanup();
    }
  });

  it('updates crosshair coordinates on subsequent pointer movements', () => {
    const { render, current, cleanup } = createHarness();

    const first = createPointerEvent(80, 100);
    const second = createPointerEvent(120, 150);
    const third = createPointerEvent(20, 30);

    try {
      render({
        options: {
          crosshair: true,
        },
      });

      act(() => {
        current().handlePointerMove(first.event);
      });

      expect(current().crosshair).toEqual({
        x: 60,
        y: 70,
        visible: true,
      });

      act(() => {
        current().handlePointerMove(second.event);
      });

      expect(current().crosshair).toEqual({
        x: 100,
        y: 120,
        visible: true,
      });

      act(() => {
        current().handlePointerMove(third.event);
      });

      expect(current().crosshair).toEqual({
        x: 0,
        y: 0,
        visible: true,
      });
    } finally {
      first.getBoundingClientRect.mockRestore();
      second.getBoundingClientRect.mockRestore();
      third.getBoundingClientRect.mockRestore();
      cleanup();
    }
  });

  it('resets crosshair when the crosshair option is disabled', () => {
    const { render, current, cleanup } = createHarness();
    const { event, getBoundingClientRect } = createPointerEvent();

    try {
      render({
        options: {
          crosshair: true,
        },
      });

      act(() => {
        current().handlePointerMove(event);
      });

      expect(current().crosshair).toEqual({
        x: 60,
        y: 70,
        visible: true,
      });

      render({
        options: {
          crosshair: false,
        },
      });

      expect(current().crosshairEnabled).toBe(false);
      expect(current().crosshair).toEqual(defaultCrosshair);

      expect(current().wrapperProps).toMatchObject({
        'data-crosshair': false,
      });

      getBoundingClientRect.mockClear();

      act(() => {
        current().handlePointerMove(event);
      });

      expect(getBoundingClientRect).not.toHaveBeenCalled();
      expect(current().crosshair).toEqual(defaultCrosshair);

      render({
        options: {
          crosshair: true,
        },
      });

      expect(current().crosshairEnabled).toBe(true);
      expect(current().crosshair).toEqual(defaultCrosshair);
    } finally {
      getBoundingClientRect.mockRestore();
      cleanup();
    }
  });

  it.each([
    {
      tooltip: { show: true, trigger: 'item' },
      enabled: true,
    },
    {
      tooltip: { show: false },
      enabled: false,
    },
    {
      tooltip: { trigger: 'none' },
      enabled: false,
    },
    {
      tooltip: { show: true, trigger: 'none' },
      enabled: false,
    },
    {
      tooltip: {},
      enabled: true,
    },
    {
      tooltip: [],
      enabled: false,
    },
    {
      tooltip: [{ show: false }],
      enabled: false,
    },
    {
      tooltip: [{ trigger: 'none' }],
      enabled: false,
    },
    {
      tooltip: [{ show: false }, { trigger: 'none' }],
      enabled: false,
    },
    {
      tooltip: [{ show: false }, { trigger: 'none' }, { show: true, trigger: 'item' }],
      enabled: true,
    },
    {
      tooltip: [{ show: true, trigger: 'axis' }],
      enabled: true,
    },
  ])('resolves crosshair availability for tooltip $tooltip', ({ tooltip, enabled }) => {
    const { render, current, cleanup } = createHarness();

    try {
      render({
        options: {
          crosshair: true,
          tooltip,
        } as Options,
      });

      expect(current().isReady).toBe(true);
      expect(current().crosshairEnabled).toBe(enabled);

      expect(current().wrapperProps).toMatchObject({
        'data-crosshair': enabled,
      });

      expect(current().crosshair).toEqual(defaultCrosshair);
    } finally {
      cleanup();
    }
  });

  it('resets visible crosshair when tooltip becomes unavailable', () => {
    const { render, current, cleanup } = createHarness();
    const { event, getBoundingClientRect } = createPointerEvent();

    try {
      render({
        options: {
          crosshair: true,
          tooltip: {
            show: true,
            trigger: 'item',
          },
        },
      });

      act(() => {
        current().handlePointerMove(event);
      });

      expect(current().crosshair.visible).toBe(true);

      render({
        options: {
          crosshair: true,
          tooltip: {
            show: false,
          },
        },
      });

      expect(current().crosshairEnabled).toBe(false);
      expect(current().crosshair).toEqual(defaultCrosshair);

      render({
        options: {
          crosshair: true,
          tooltip: {
            show: true,
            trigger: 'item',
          },
        },
      });

      expect(current().crosshairEnabled).toBe(true);

      act(() => {
        current().handlePointerMove(event);
      });

      expect(current().crosshair.visible).toBe(true);

      render({
        options: {
          crosshair: true,
          tooltip: {
            trigger: 'none',
          },
        },
      });

      expect(current().crosshairEnabled).toBe(false);
      expect(current().crosshair).toEqual(defaultCrosshair);
    } finally {
      getBoundingClientRect.mockRestore();
      cleanup();
    }
  });

  it('rebuilds definition and chart options when data changes', () => {
    const { render, current, cleanup } = createHarness();

    try {
      render();

      const initialDefinition = current().definition;
      const initialOptions = current().chartOptions;

      render({
        data: {
          labels: ['A', 'B'],
          series: [
            {
              label: 'Sales',
              data: [100, 50],
            },
          ],
        },
      });

      expect(current().isReady).toBe(true);
      expect(current().definition).not.toBe(initialDefinition);
      expect(current().chartOptions).not.toBe(initialOptions);

      expect(current().definition).toMatchObject({
        labels: ['A', 'B'],
        series: [
          {
            label: 'Sales',
            data: [100, 50],
          },
        ],
      });

      expect(current().chartOptions).toMatchObject({
        series: [
          {
            name: 'Sales',
            data: [
              { name: 'A', value: 100 },
              { name: 'B', value: 50 },
            ],
          },
        ],
      });
    } finally {
      cleanup();
    }
  });
});
