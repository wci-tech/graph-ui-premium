import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { act, createElement } from 'react';
import type * as ReactModule from 'react';
import { createRoot } from 'react-dom/client';

import { useChartjs } from '@/components/chartjs/hooks/useChartjs';

const mocks = vi.hoisted(() => ({
  destroy: vi.fn(),
  reset: vi.fn(),
  update: vi.fn(),
  config: vi.fn(() => ({})),
  refCallCount: 0,
  captureChartRef: false,
  chartRef: null as { current: unknown } | null,
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof ReactModule>();

  return {
    ...actual,
    useRef: (initialValue: unknown) => {
      const ref = actual.useRef(initialValue);

      if (mocks.captureChartRef) {
        mocks.refCallCount += 1;

        if (mocks.refCallCount === 2) {
          mocks.chartRef = ref;
        }
      }

      return ref;
    },
  };
});

vi.mock('chart.js/auto', () => ({
  Chart: class {
    destroy = mocks.destroy;
    reset = mocks.reset;
    update = mocks.update;
  },
}));

vi.mock('@/components/chartjs/utils/ChartJS.utils', () => ({
  getDatasets: () => [],
  createChartConfig: mocks.config,
}));

vi.mock('@/components/chartjs/hooks/useChartDownload', () => ({
  useChartDownload: () => ({
    handleDownload: vi.fn(),
  }),
}));

const data = {
  labels: ['A'],
  datasets: [{ label: 'A', data: [1] }],
};

type HarnessProps = {
  readonly attach: boolean;
  readonly type: 'line' | 'bar';
};

function Harness({ attach, type }: HarnessProps) {
  const { canvasRef } = useChartjs({ type, data });

  return attach ? createElement('canvas', { ref: canvasRef }) : null;
}

beforeEach(() => {
  vi.clearAllMocks();

  mocks.refCallCount = 0;
  mocks.captureChartRef = false;
  mocks.chartRef = null;
});

afterEach(() => {
  vi.restoreAllMocks();
});

it('creates, replays and destroys charts, ignoring stale frames', () => {
  const root = createRoot(document.createElement('div'));
  const frames: FrameRequestCallback[] = [];

  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
    (callback) => frames.push(callback),
  );

  const cancel = vi
    .spyOn(window, 'cancelAnimationFrame')
    .mockImplementation(() => { });

  try {
    act(() =>
      root.render(
        createElement(Harness, {
          attach: false,
          type: 'line',
        }),
      ),
    );

    expect(mocks.config).not.toHaveBeenCalled();

    act(() =>
      root.render(
        createElement(Harness, {
          attach: true,
          type: 'line',
        }),
      ),
    );

    expect(mocks.config).toHaveBeenCalledTimes(1);

    frames[0]?.(0);
    frames[1]?.(0);

    expect(mocks.reset).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledTimes(1);

    act(() =>
      root.render(
        createElement(Harness, {
          attach: true,
          type: 'bar',
        }),
      ),
    );

    frames[1]?.(0);

    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.destroy).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
  }

  expect(cancel).toHaveBeenCalled();
  expect(mocks.destroy).toHaveBeenCalledTimes(2);
});

it('cleans up before the second animation frame is scheduled', () => {
  const root = createRoot(document.createElement('div'));
  const frames: FrameRequestCallback[] = [];

  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
    (callback) => frames.push(callback),
  );

  const cancel = vi
    .spyOn(window, 'cancelAnimationFrame')
    .mockImplementation(() => { });

  try {
    act(() =>
      root.render(
        createElement(Harness, {
          attach: true,
          type: 'line',
        }),
      ),
    );

    expect(frames).toHaveLength(1);
    expect(mocks.config).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
  }

  expect(cancel).toHaveBeenCalledTimes(1);
  expect(cancel).toHaveBeenCalledWith(1);
  expect(mocks.destroy).toHaveBeenCalledTimes(1);
  expect(mocks.reset).not.toHaveBeenCalled();
  expect(mocks.update).not.toHaveBeenCalled();
});

it('ignores animation callbacks executed after chart cleanup', () => {
  const root = createRoot(document.createElement('div'));
  const frames: FrameRequestCallback[] = [];

  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
    (callback) => frames.push(callback),
  );

  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => { });

  try {
    act(() =>
      root.render(
        createElement(Harness, {
          attach: true,
          type: 'line',
        }),
      ),
    );

    frames[0]?.(0);

    expect(frames).toHaveLength(2);
  } finally {
    act(() => root.unmount());
  }

  frames[1]?.(0);

  expect(mocks.destroy).toHaveBeenCalledTimes(1);
  expect(mocks.reset).not.toHaveBeenCalled();
  expect(mocks.update).not.toHaveBeenCalled();
});

it('preserves a replacement chart reference during cleanup', () => {
  const root = createRoot(document.createElement('div'));

  vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);

  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => { });

  const replacementChart = {
    destroy: vi.fn(),
    reset: vi.fn(),
    update: vi.fn(),
  };

  mocks.captureChartRef = true;

  mocks.destroy.mockImplementationOnce(() => {
    if (mocks.chartRef) {
      mocks.chartRef.current = replacementChart;
    }
  });

  try {
    act(() =>
      root.render(
        createElement(Harness, {
          attach: true,
          type: 'line',
        }),
      ),
    );

    expect(mocks.config).toHaveBeenCalledTimes(1);
    expect(mocks.chartRef).not.toBeNull();
    expect(mocks.chartRef?.current).toBeTruthy();
  } finally {
    act(() => root.unmount());

    mocks.captureChartRef = false;
  }

  expect(mocks.destroy).toHaveBeenCalledTimes(1);
  expect(mocks.chartRef?.current).toBe(replacementChart);
  expect(replacementChart.destroy).not.toHaveBeenCalled();
});