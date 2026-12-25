import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useUPlot } from '@/components/uplot/hooks/useUPlot';
import {
  DEFAULT_UPLOT_EXPORT_FILE_NAME,
  DEFAULT_UPLOT_HEIGHT,
} from '@/components/uplot/utils/UPlot.constants';
import { createUPlotOptions, toUPlotData } from '@/components/uplot/utils/UPlot.utils';

const mocks = vi.hoisted(() => ({
  destroy: vi.fn(),
  setSize: vi.fn(),
  constructor: vi.fn(),
  observe: vi.fn(),
  disconnect: vi.fn(),
}));

vi.mock('uplot', () => ({
  default: class {
    constructor(...args: unknown[]) {
      mocks.constructor(...args);
    }

    destroy = mocks.destroy;
    setSize = mocks.setSize;
  },
}));

vi.mock('@/components/uplot/utils/UPlot.utils', () => ({
  createUPlotOptions: vi.fn(() => ({})),
  toUPlotData: vi.fn(() => [
    [0, 1],
    [100, 200],
  ]),
}));

type HookParams = Parameters<typeof useUPlot>[0];
type HookResult = ReturnType<typeof useUPlot>;

const createData = (): NonNullable<HookParams['data']> => ({
  labels: ['January', 'February'],
  series: [
    {
      label: 'Revenue',
      data: [100, 200],
      color: '#3155e7',
    },
  ],
});

const frames: FrameRequestCallback[] = [];
const resizeCallbacks: ResizeObserverCallback[] = [];

const runFrame = (index = 0) => {
  act(() => {
    frames[index]?.(0);
  });
};

const triggerResize = () => {
  act(() => {
    resizeCallbacks[0]?.([], {} as ResizeObserver);
  });
};

const mount = (params: HookParams = {}, attachRef = true) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const results: HookResult[] = [];

  document.body.appendChild(container);

  const Harness = (props: HookParams) => {
    const result = useUPlot(props);

    results.push(result);

    return createElement('div', {
      ref: attachRef ? result.chartRef : null,
    });
  };

  const render = (nextParams: HookParams) => {
    act(() => {
      root.render(createElement(Harness, nextParams));
    });
  };

  render(params);

  const getResult = (): HookResult => {
    const result = results[results.length - 1];

    if (!result) {
      throw new Error('Expected useUPlot result');
    }

    return result;
  };

  const unmount = () => {
    act(() => {
      root.unmount();
    });

    container.remove();
  };

  return {
    getResult,
    render,
    unmount,
  };
};

describe('useUPlot', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    frames.length = 0;
    resizeCallbacks.length = 0;

    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((callback: FrameRequestCallback) => {
        frames.push(callback);

        return frames.length;
      }),
    );

    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          resizeCallbacks.push(callback);
        }

        observe = mocks.observe;
        disconnect = mocks.disconnect;
      },
    );

    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('returns the initial hook state without data', () => {
    const { getResult, unmount } = mount();

    try {
      const result = getResult();

      expect(result.chartRef.current).toBeInstanceOf(HTMLDivElement);

      expect(result.hoverInfo).toBeNull();
      expect(result.handleDownload).toBeTypeOf('function');

      expect(requestAnimationFrame).not.toHaveBeenCalled();
      expect(mocks.constructor).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('does not initialize without a chart container', () => {
    const { unmount } = mount({ data: createData() }, false);

    try {
      expect(requestAnimationFrame).not.toHaveBeenCalled();
      expect(mocks.observe).not.toHaveBeenCalled();
      expect(mocks.constructor).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('does not initialize with empty series', () => {
    const { unmount } = mount({
      data: {
        labels: ['January'],
        series: [],
      },
    });

    try {
      expect(requestAnimationFrame).not.toHaveBeenCalled();
      expect(mocks.constructor).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('handles a definition without labels or series', () => {
    const { unmount } = mount({
      data: {},
    });

    try {
      expect(requestAnimationFrame).not.toHaveBeenCalled();
      expect(mocks.constructor).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('initializes the chart with default options', () => {
    const { getResult, unmount } = mount({
      data: createData(),
    });

    try {
      runFrame();

      expect(toUPlotData).toHaveBeenCalledWith({
        labels: ['January', 'February'],
        series: [
          {
            label: 'Revenue',
            data: [100, 200],
            color: '#3155e7',
          },
        ],
        appearance: 'solid',
      });

      expect(createUPlotOptions).toHaveBeenCalledWith({
        definition: expect.objectContaining({
          appearance: 'solid',
        }),
        width: 800,
        height: DEFAULT_UPLOT_HEIGHT,
        onCursorMove: expect.any(Function),
      });

      expect(mocks.constructor).toHaveBeenCalledWith(
        {},
        [
          [0, 1],
          [100, 200],
        ],
        getResult().chartRef.current,
      );

      expect(mocks.observe).toHaveBeenCalledWith(getResult().chartRef.current);
    } finally {
      unmount();
    }
  });

  it('initializes the chart with custom options and colors', () => {
    const data: NonNullable<HookParams['data']> = {
      ...createData(),
      appearance: 'smooth',
      colors: ['red', 'blue'],
      axisColor: '#111111',
      gridColor: '#222222',
      pointFillColor: '#333333',
    };

    const { unmount } = mount({
      data,
      options: {
        height: 450,
        fileName: 'custom-chart',
      },
    });

    try {
      runFrame();

      expect(createUPlotOptions).toHaveBeenCalledWith({
        definition: data,
        width: 800,
        height: 450,
        onCursorMove: expect.any(Function),
      });
    } finally {
      unmount();
    }
  });

  it('updates hover information on cursor movement', () => {
    const { getResult, unmount } = mount({
      data: createData(),
    });

    try {
      runFrame();

      const params = vi.mocked(createUPlotOptions).mock.calls[0]?.[0];

      const hoverInfo = {
        time: 'January',
        series: [
          {
            label: 'Revenue',
            value: 100,
            color: '#3155e7',
          },
        ],
      };

      act(() => {
        params?.onCursorMove(hoverInfo);
      });

      expect(getResult().hoverInfo).toEqual(hoverInfo);
    } finally {
      unmount();
    }
  });

  it('destroys the previous instance before rendering again', () => {
    const { unmount } = mount({
      data: createData(),
    });

    try {
      runFrame();

      expect(mocks.destroy).not.toHaveBeenCalled();

      runFrame();

      expect(mocks.destroy).toHaveBeenCalledTimes(1);
      expect(mocks.constructor).toHaveBeenCalledTimes(2);
    } finally {
      unmount();
    }
  });

  it('ignores resize events before chart initialization', () => {
    const { unmount } = mount({
      data: createData(),
    });

    try {
      triggerResize();

      expect(mocks.setSize).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('resizes the initialized chart', () => {
    const { unmount } = mount({
      data: createData(),
      options: {
        height: 500,
      },
    });

    try {
      runFrame();
      triggerResize();

      expect(mocks.setSize).toHaveBeenCalledWith({
        width: 800,
        height: 500,
      });
    } finally {
      unmount();
    }
  });

  it('ignores resize events when the chart ref is missing', () => {
    const { getResult, unmount } = mount({
      data: createData(),
    });

    try {
      runFrame();

      const chartRef = getResult().chartRef;
      const element = chartRef.current;

      chartRef.current = null;

      triggerResize();

      expect(mocks.setSize).not.toHaveBeenCalled();

      chartRef.current = element;
    } finally {
      unmount();
    }
  });

  it('reinitializes the chart when data changes', () => {
    const { render, unmount } = mount({
      data: createData(),
    });

    try {
      runFrame();

      render({
        data: {
          labels: ['March'],
          series: [
            {
              label: 'Revenue',
              data: [300],
            },
          ],
        },
      });

      expect(mocks.destroy).toHaveBeenCalledTimes(1);
      expect(mocks.disconnect).toHaveBeenCalledTimes(1);

      runFrame(1);

      expect(mocks.constructor).toHaveBeenCalledTimes(2);

      expect(toUPlotData).toHaveBeenLastCalledWith({
        labels: ['March'],
        series: [
          {
            label: 'Revenue',
            data: [300],
          },
        ],
        appearance: 'solid',
      });
    } finally {
      unmount();
    }
  });

  it('cleans up an initialized chart on unmount', () => {
    const { unmount } = mount({
      data: createData(),
    });

    runFrame();
    unmount();

    expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
    expect(mocks.disconnect).toHaveBeenCalledTimes(1);
    expect(mocks.destroy).toHaveBeenCalledTimes(1);
  });

  it('cleans up before the animation frame runs', () => {
    const { unmount } = mount({
      data: createData(),
    });

    unmount();

    expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
    expect(mocks.disconnect).toHaveBeenCalledTimes(1);
    expect(mocks.destroy).not.toHaveBeenCalled();
  });

  it('ignores downloads without a chart container', () => {
    const { getResult, unmount } = mount({}, false);

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    try {
      getResult().handleDownload('png');

      expect(clickSpy).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it('ignores downloads without a canvas', () => {
    const { getResult, unmount } = mount();

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    try {
      getResult().handleDownload('png');

      expect(clickSpy).not.toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  it.each([
    { format: 'png', imageType: 'image/png' },
    { format: 'jpg', imageType: 'image/jpeg' },
  ] as const)('downloads the chart as $format', ({ format, imageType }) => {
    const { getResult, unmount } = mount({
      options: {
        fileName: 'custom-chart',
      },
    });

    const canvas = document.createElement('canvas');

    const toDataURL = vi
      .spyOn(canvas, 'toDataURL')
      .mockReturnValue(`data:${imageType};base64,test`);

    const links: HTMLAnchorElement[] = [];

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      links.push(this);
    });

    try {
      getResult().chartRef.current?.appendChild(canvas);

      getResult().handleDownload(format);

      expect(toDataURL).toHaveBeenCalledWith(imageType);
      expect(clickSpy).toHaveBeenCalledTimes(1);

      expect(links[0]?.download).toBe(`custom-chart.${format}`);

      expect(links[0]?.href).toBe(`data:${imageType};base64,test`);
    } finally {
      unmount();
    }
  });

  it('downloads using the default file name', () => {
    const { getResult, unmount } = mount();

    const canvas = document.createElement('canvas');

    vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,test');

    const links: HTMLAnchorElement[] = [];

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      links.push(this);
    });

    try {
      getResult().chartRef.current?.appendChild(canvas);

      getResult().handleDownload('png');

      expect(links[0]?.download).toBe(`${DEFAULT_UPLOT_EXPORT_FILE_NAME}.png`);
    } finally {
      unmount();
    }
  });
});
