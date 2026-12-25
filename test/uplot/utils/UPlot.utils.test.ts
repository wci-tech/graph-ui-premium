import type uPlot from 'uplot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { UPlotAppearance, UPlotDefinition } from '@/components/uplot/UPlot.types';
import { createUPlotOptions, toUPlotData } from '@/components/uplot/utils/UPlot.utils';

const mocks = vi.hoisted(() => ({
  spline: vi.fn(),
  stepped: vi.fn(),
  paths: {
    spline: undefined as ReturnType<typeof vi.fn> | undefined,
    stepped: undefined as ReturnType<typeof vi.fn> | undefined,
  },
}));

vi.mock('uplot', () => ({
  default: {
    paths: mocks.paths,
  },
}));

const createDefinition = (overrides: Partial<UPlotDefinition> = {}): UPlotDefinition => ({
  labels: ['January', 'February', 'March'],
  series: [
    {
      label: 'Revenue',
      data: [100, 200, 300],
      color: '#3155e7',
    },
  ],
  ...overrides,
});

const createOptions = (definition: UPlotDefinition = {}, onCursorMove = vi.fn()) =>
  createUPlotOptions({
    definition,
    width: 800,
    height: 400,
    onCursorMove,
  });

describe('toUPlotData', () => {
  it('transforms labels into numeric indexes', () => {
    expect(toUPlotData(createDefinition())).toEqual([
      [0, 1, 2],
      [100, 200, 300],
    ]);
  });

  it('transforms multiple series', () => {
    const definition = createDefinition({
      series: [
        {
          label: 'Revenue',
          data: [100, 200, 300],
        },
        {
          label: 'Expenses',
          data: [50, 100, 150],
        },
      ],
    });

    expect(toUPlotData(definition)).toEqual([
      [0, 1, 2],
      [100, 200, 300],
      [50, 100, 150],
    ]);
  });

  it('creates new series arrays', () => {
    const values = [100, 200];

    const result = toUPlotData({
      labels: ['A', 'B'],
      series: [
        {
          label: 'Revenue',
          data: values,
        },
      ],
    });

    expect(result[1]).toEqual(values);
    expect(result[1]).not.toBe(values);
  });

  it('handles missing labels and series', () => {
    expect(toUPlotData({})).toEqual([[]]);
  });

  it('handles empty labels and series', () => {
    expect(
      toUPlotData({
        labels: [],
        series: [],
      }),
    ).toEqual([[]]);
  });

  it('handles labels without series', () => {
    expect(
      toUPlotData({
        labels: ['A', 'B'],
      }),
    ).toEqual([[0, 1]]);
  });

  it('handles series without labels', () => {
    expect(
      toUPlotData({
        series: [
          {
            label: 'Revenue',
            data: [100, 200],
          },
        ],
      }),
    ).toEqual([[], [100, 200]]);
  });
});

describe('createUPlotOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.spline.mockReturnValue(vi.fn());
    mocks.stepped.mockReturnValue(vi.fn());

    mocks.paths.spline = mocks.spline;
    mocks.paths.stepped = mocks.stepped;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates default chart options', () => {
    const result = createOptions();

    expect(result.width).toBe(800);
    expect(result.height).toBe(400);

    expect(result.cursor).toMatchObject({
      show: true,
      drag: {
        setScale: false,
      },
      points: {
        show: true,
        size: 8,
        fill: '#ffffff',
        stroke: expect.any(Function),
      },
    });

    expect(result.series).toEqual([
      {
        label: 'Time',
      },
    ]);

    expect(result.axes).toEqual([
      {
        stroke: '#999999',
        values: expect.any(Function),
      },
      {
        stroke: '#999999',
        grid: {
          stroke: '#eeeeee',
          width: 1,
        },
      },
    ]);
  });

  it('applies custom axis, grid and point colors', () => {
    const result = createOptions({
      axisColor: '#111111',
      gridColor: '#222222',
      pointFillColor: '#333333',
    });

    expect(result.cursor?.points).toMatchObject({
      fill: '#333333',
    });

    expect(result.axes?.[0]?.stroke).toBe('#111111');
    expect(result.axes?.[1]?.stroke).toBe('#111111');

    expect(result.axes?.[1]?.grid).toEqual({
      stroke: '#222222',
      width: 1,
    });
  });

  it('creates the default series configuration', () => {
    const result = createOptions(createDefinition());

    expect(result.series[1]).toEqual({
      label: 'Revenue',
      stroke: '#3155e7',
      width: 2,
      fill: '#3155e718',
      points: {
        show: false,
      },
    });
  });

  it('prioritizes series color over other colors', () => {
    const result = createOptions({
      colors: ['blue'],
      series: [
        {
          label: 'Revenue',
          data: [100],
          color: 'red',
          borderColor: 'green',
        },
      ],
    });

    expect(result.series[1]?.stroke).toBe('red');
  });

  it('uses the series border color as fallback', () => {
    const result = createOptions({
      colors: ['blue'],
      series: [
        {
          label: 'Revenue',
          data: [100],
          borderColor: 'green',
        },
      ],
    });

    expect(result.series[1]?.stroke).toBe('green');
  });

  it('uses the definition color as fallback', () => {
    const result = createOptions({
      colors: ['blue'],
      series: [
        {
          label: 'Revenue',
          data: [100],
        },
      ],
    });

    expect(result.series[1]?.stroke).toBe('blue');
  });

  it('uses the default series color and label', () => {
    const result = createOptions({
      series: [
        {
          data: [100],
        },
        {
          data: [200],
        },
      ],
    });

    expect(result.series[1]).toMatchObject({
      label: 'Series 1',
      stroke: '#763d6c',
      fill: '#763d6c18',
    });

    expect(result.series[2]).toMatchObject({
      label: 'Series 2',
      stroke: '#763d6c',
    });
  });

  it('preserves empty string series colors and labels', () => {
    const result = createOptions({
      series: [
        {
          label: '',
          color: '',
          data: [100],
        },
      ],
    });

    expect(result.series[1]?.label).toBe('');
    expect(result.series[1]?.stroke).toBe('');
  });

  it('uses solid appearance by default', () => {
    const result = createOptions(createDefinition());

    expect(result.series[1]?.paths).toBeUndefined();

    expect(mocks.spline).not.toHaveBeenCalled();
    expect(mocks.stepped).not.toHaveBeenCalled();
  });

  it('resolves smooth appearance', () => {
    const result = createOptions(
      createDefinition({
        appearance: 'smooth',
      }),
    );

    expect(mocks.spline).toHaveBeenCalledTimes(1);

    expect(result.series[1]?.paths).toBe(mocks.spline.mock.results[0]?.value);
  });

  it('resolves stepped appearance', () => {
    const result = createOptions(
      createDefinition({
        appearance: 'stepped',
      }),
    );

    expect(mocks.stepped).toHaveBeenCalledWith({
      align: 1,
    });

    expect(result.series[1]?.paths).toBe(mocks.stepped.mock.results[0]?.value);
  });

  it.each(['solid', 'smooth', 'stepped'] as UPlotAppearance[])(
    'prioritizes the series %s appearance',
    (appearance) => {
      const result = createOptions({
        appearance: 'smooth',
        series: [
          {
            label: 'Revenue',
            data: [100],
            appearance,
          },
        ],
      });

      if (appearance === 'solid') {
        expect(result.series[1]?.paths).toBeUndefined();
        expect(mocks.spline).not.toHaveBeenCalled();
        expect(mocks.stepped).not.toHaveBeenCalled();
      }

      if (appearance === 'smooth') {
        expect(mocks.spline).toHaveBeenCalledTimes(1);
        expect(mocks.stepped).not.toHaveBeenCalled();
      }

      if (appearance === 'stepped') {
        expect(mocks.stepped).toHaveBeenCalledWith({
          align: 1,
        });

        expect(mocks.spline).not.toHaveBeenCalled();
      }
    },
  );

  it('handles an unavailable spline path factory', () => {
    mocks.paths.spline = undefined;

    const result = createOptions(
      createDefinition({
        appearance: 'smooth',
      }),
    );

    expect(result.series[1]?.paths).toBeUndefined();
    expect(mocks.spline).not.toHaveBeenCalled();
  });

  it('handles an unavailable stepped path factory', () => {
    mocks.paths.stepped = undefined;

    const result = createOptions(
      createDefinition({
        appearance: 'stepped',
      }),
    );

    expect(result.series[1]?.paths).toBeUndefined();
    expect(mocks.stepped).not.toHaveBeenCalled();
  });

  it('resolves axis labels and falls back to numeric values', () => {
    const result = createOptions(createDefinition());

    const values = result.axes?.[0]?.values;

    if (typeof values !== 'function') {
      throw new Error('Expected axis values formatter');
    }

    const chart = {} as uPlot;

    expect(values(chart, [0, 1, 2, 3], 0, 0, 0)).toEqual(['January', 'February', 'March', 3]);
  });

  it('resolves the cursor point stroke from the chart series', () => {
    const result = createOptions();

    const stroke = result.cursor?.points?.stroke;

    if (typeof stroke !== 'function') {
      throw new Error('Expected cursor stroke formatter');
    }

    const chart = {
      series: [
        {},
        {
          stroke: '#3155e7',
        },
        {},
      ],
    } as unknown as uPlot;

    expect(stroke(chart, 1)).toBe('#3155e7');
    expect(stroke(chart, 2)).toBe('#763d6c');
    expect(stroke(chart, 3)).toBe('#763d6c');
  });

  it.each([null, undefined])('ignores cursor movement with index %s', (idx) => {
    const onCursorMove = vi.fn();

    const result = createOptions(createDefinition(), onCursorMove);

    const chart = {
      cursor: { idx },
    } as unknown as uPlot;

    result.hooks?.setCursor?.[0]?.(chart);

    expect(onCursorMove).not.toHaveBeenCalled();
  });

  it('returns cursor information for a valid index', () => {
    const onCursorMove = vi.fn();

    const result = createOptions(createDefinition(), onCursorMove);

    const chart = {
      cursor: {
        idx: 1,
      },
      series: [
        {
          label: 'Time',
        },
        {
          label: 'Revenue',
          stroke: '#3155e7',
        },
      ],
      data: [
        [0, 1, 2],
        [100, 200, 300],
      ],
    } as unknown as uPlot;

    result.hooks?.setCursor?.[0]?.(chart);

    expect(onCursorMove).toHaveBeenCalledWith({
      time: 'February',
      series: [
        {
          label: 'Revenue',
          value: 200,
          color: '#3155e7',
        },
      ],
    });
  });

  it('uses fallback time, values, labels and colors', () => {
    const onCursorMove = vi.fn();

    const result = createOptions({}, onCursorMove);

    const chart = {
      cursor: {
        idx: 3,
      },
      series: [
        {},
        {},
        {
          label: 123,
        },
      ],
      data: [
        [0, 1],
        [100, 200],
      ],
    } as unknown as uPlot;

    result.hooks?.setCursor?.[0]?.(chart);

    expect(onCursorMove).toHaveBeenCalledWith({
      time: 3,
      series: [
        {
          label: 'Series 1',
          value: null,
          color: '#763d6c',
        },
        {
          label: 'Series 2',
          value: null,
          color: '#763d6c',
        },
      ],
    });
  });

  it('resolves HTML element series labels', () => {
    const onCursorMove = vi.fn();

    const label = document.createElement('span');

    label.textContent = '  Revenue  ';

    const result = createOptions({}, onCursorMove);

    const chart = {
      cursor: {
        idx: 0,
      },
      series: [
        {},
        {
          label,
          stroke: 'red',
        },
      ],
      data: [[0], [100]],
    } as unknown as uPlot;

    result.hooks?.setCursor?.[0]?.(chart);

    expect(onCursorMove).toHaveBeenCalledWith({
      time: 0,
      series: [
        {
          label: 'Revenue',
          value: 100,
          color: 'red',
        },
      ],
    });
  });

  it.each(['', '   ', null])('uses a fallback for empty HTML label text: %s', (textContent) => {
    const onCursorMove = vi.fn();

    const label = document.createElement('span');

    Object.defineProperty(label, 'textContent', {
      configurable: true,
      value: textContent,
    });

    const result = createOptions({}, onCursorMove);

    const chart = {
      cursor: {
        idx: 0,
      },
      series: [
        {},
        {
          label,
        },
      ],
      data: [[0], [null]],
    } as unknown as uPlot;

    result.hooks?.setCursor?.[0]?.(chart);

    expect(onCursorMove).toHaveBeenCalledWith({
      time: 0,
      series: [
        {
          label: 'Series 1',
          value: null,
          color: '#763d6c',
        },
      ],
    });
  });

  it('preserves zero cursor values and empty string labels', () => {
    const onCursorMove = vi.fn();

    const result = createOptions(
      {
        labels: [''],
      },
      onCursorMove,
    );

    const chart = {
      cursor: {
        idx: 0,
      },
      series: [
        {},
        {
          label: '',
          stroke: '',
        },
      ],
      data: [[0], [0]],
    } as unknown as uPlot;

    result.hooks?.setCursor?.[0]?.(chart);

    expect(onCursorMove).toHaveBeenCalledWith({
      time: '',
      series: [
        {
          label: '',
          value: 0,
          color: '',
        },
      ],
    });
  });
});
