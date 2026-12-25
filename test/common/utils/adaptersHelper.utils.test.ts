import { describe, expect, it } from 'vitest';

import type { ChartSeriesData } from '@/engines/engine.types';

import {
  isNumberSeriesData,
  isBubblePoint,
  isBubbleTuple,
  isScatterPoint,
  isCandlestickPoint,
  isGanttTask,
  isHeatmapPoint,
  isBubblePointSeriesData,
  isBubbleTupleSeriesData,
  isScatterPointSeriesData,
  isCandlestickSeriesData,
  isGanttSeriesData,
  isHeatmapSeriesData,
  toNumberSeriesData,
  toBubblePointSeriesData,
  toBubbleTupleSeriesData,
  toScatterPointSeriesData,
  toCandlestickSeriesData,
  toGanttSeriesData,
  toHeatmapSeriesData,
} from '@/common/utils/adaptersHelper.utils';

const bubble = { x: 10, y: 20, r: 5 };
const tuple = [10, 20, 5] as const;
const scatter = { x: 10, y: 20 };

const candle = {
  t: '2026-01-01',
  o: 10,
  h: 15,
  l: 5,
  c: 12,
  v: 100,
};

const task = {
  label: 'Task A',
  start: '2026-01-01',
  end: '2026-01-05',
};

const heatmap = {
  x: 'Jan',
  y: 'Monday',
  v: 10,
};

const asSeries = (data: unknown): ChartSeriesData => data as ChartSeriesData;

describe('adaptersHelper utilities', () => {
  describe('isNumberSeriesData', () => {
    it('validates numeric series', () => {
      expect(isNumberSeriesData([1, 2, 3])).toBe(true);
      expect(isNumberSeriesData([])).toBe(true);
      expect(isNumberSeriesData(asSeries([1, '2']))).toBe(false);
    });
  });

  describe('point validation', () => {
    it.each([isBubblePoint, isScatterPoint, isCandlestickPoint, isGanttTask, isHeatmapPoint])(
      'rejects non-record values',
      (validate) => {
        for (const value of [undefined, null, 10, 'invalid', [], true]) {
          expect(validate(value)).toBe(false);
        }
      },
    );

    it('validates bubble points', () => {
      expect(isBubblePoint(bubble)).toBe(true);

      for (const key of ['x', 'y', 'r'] as const) {
        expect(isBubblePoint({ ...bubble, [key]: 'invalid' })).toBe(false);
      }
    });

    it('validates bubble tuples', () => {
      expect(isBubbleTuple(tuple)).toBe(true);
      expect(isBubbleTuple([1, 2, 3, 4])).toBe(true);

      for (const value of [null, {}, [], [1, 2], ['1', 2, 3], [1, '2', 3], [1, 2, '3']]) {
        expect(isBubbleTuple(value)).toBe(false);
      }
    });

    it('validates scatter points', () => {
      expect(isScatterPoint(scatter)).toBe(true);
      expect(isScatterPoint({ x: '10', y: 20 })).toBe(false);
      expect(isScatterPoint({ x: 10, y: '20' })).toBe(false);
    });

    it('validates candlestick timestamps and values', () => {
      expect(isCandlestickPoint(candle)).toBe(true);

      for (const t of [Date.now(), new Date()]) {
        expect(isCandlestickPoint({ ...candle, t })).toBe(true);
      }

      expect(isCandlestickPoint({ ...candle, t: null })).toBe(false);

      for (const key of ['o', 'h', 'l', 'c', 'v'] as const) {
        expect(
          isCandlestickPoint({
            ...candle,
            [key]: String(candle[key]),
          }),
        ).toBe(true);

        expect(
          isCandlestickPoint({
            ...candle,
            [key]: null,
          }),
        ).toBe(false);
      }
    });

    it('validates Gantt tasks and optional colors', () => {
      expect(isGanttTask(task)).toBe(true);

      expect(
        isGanttTask({
          ...task,
          start: 100,
          end: 200,
          color: 'red',
        }),
      ).toBe(true);

      expect(
        isGanttTask({
          ...task,
          start: new Date(),
          end: new Date(),
        }),
      ).toBe(true);

      for (const override of [{ label: 10 }, { start: null }, { end: null }, { color: 10 }]) {
        expect(isGanttTask({ ...task, ...override })).toBe(false);
      }
    });

    it('validates heatmap points and optional colors', () => {
      expect(isHeatmapPoint(heatmap)).toBe(true);

      expect(isHeatmapPoint({ ...heatmap, color: 'red' })).toBe(true);

      for (const override of [{ x: 10 }, { y: 20 }, { v: '10' }, { color: 10 }]) {
        expect(isHeatmapPoint({ ...heatmap, ...override })).toBe(false);
      }
    });
  });

  describe('series validation', () => {
    it.each([
      {
        validate: isBubblePointSeriesData,
        point: bubble,
      },
      {
        validate: isBubbleTupleSeriesData,
        point: tuple,
      },
      {
        validate: isScatterPointSeriesData,
        point: scatter,
      },
      {
        validate: isCandlestickSeriesData,
        point: candle,
      },
      {
        validate: isGanttSeriesData,
        point: task,
      },
      {
        validate: isHeatmapSeriesData,
        point: heatmap,
      },
    ])('validates supported series data', ({ validate, point }) => {
      expect(validate(asSeries([point]))).toBe(true);
      expect(validate(asSeries([point, null]))).toBe(false);
      expect(validate([])).toBe(true);
    });
  });

  describe('series conversion', () => {
    it.each([
      {
        convert: toNumberSeriesData,
        data: [1, 2, 3],
      },
      {
        convert: toBubblePointSeriesData,
        data: [bubble],
      },
      {
        convert: toBubbleTupleSeriesData,
        data: [tuple],
      },
      {
        convert: toScatterPointSeriesData,
        data: [scatter],
      },
      {
        convert: toCandlestickSeriesData,
        data: [candle],
      },
      {
        convert: toGanttSeriesData,
        data: [task],
      },
      {
        convert: toHeatmapSeriesData,
        data: [heatmap],
      },
    ])('copies valid data and rejects invalid data', ({ convert, data }) => {
      const result = convert(asSeries(data));

      expect(result).toEqual(data);
      expect(result).not.toBe(data);
      expect(convert(asSeries([null]))).toEqual([]);
      expect(convert([])).toEqual([]);
    });

    it('converts bubble tuples into bubble points', () => {
      expect(toBubblePointSeriesData(asSeries([tuple]))).toEqual([bubble]);
    });

    it('converts bubble points into bubble tuples', () => {
      expect(toBubbleTupleSeriesData(asSeries([bubble]))).toEqual([tuple]);
    });
  });
});
