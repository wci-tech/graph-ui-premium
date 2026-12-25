import { expect, it } from 'vitest';
import type { EChartsOption } from 'echarts';
import {
  applyEChartsSeriesAnimation,
  createInitialLoadOptions,
  getAnimationGuardDuration,
} from '@/components/echarts/utils/ECharts.animation';
it('applies defaults and overrides', () => {
  const chart: EChartsOption = { series: [{ type: 'bar', data: [1] }] };
  for (const options of [undefined, null, [], 1, {}]) {
    expect(applyEChartsSeriesAnimation(chart, options)).toMatchObject({
      animation: true,
      animationDuration: 1800,
      animationDurationUpdate: 1800,
      animationEasing: 'cubicOut',
      series: [{ animation: true }],
    });
  }
  const options = {
    animation: false,
    animationDuration: 0,
    animationDurationUpdate: 20,
    animationDelay: 3,
    animationDelayUpdate: 4,
    animationEasing: 'linear',
    animationEasingUpdate: 'linear',
  };
  expect(applyEChartsSeriesAnimation(chart, options)).toMatchObject({
    ...options,
    series: [options],
  });
  expect(applyEChartsSeriesAnimation({}, {}).series).toEqual([]);
});
it('creates zero states', () => {
  const chart = {
    series: [
      { data: 5 },
      { data: [1, [2, 'x'], { value: 3 }, { value: 'x' }, 'x', null] },
      { data: 'x' },
    ],
  } as unknown as EChartsOption;
  expect(createInitialLoadOptions(chart)).toMatchObject({
    animation: false,
    series: [
      { animation: false, data: 0 },
      { data: [0, [0, 'x'], { value: 0 }, { value: 'x' }, 'x', null] },
      { data: 'x' },
    ],
  });
  expect(createInitialLoadOptions({}).series).toEqual([]);
});
it('resolves guard duration', () => {
  expect(getAnimationGuardDuration({})).toBe(1950);
  expect(getAnimationGuardDuration({ animationDuration: 100, animationDelay: 20 })).toBe(270);
  expect(
    getAnimationGuardDuration({
      animationDurationUpdate: 200,
      animationDelayUpdate: 40,
      animationDelay: 10,
    }),
  ).toBe(390);
  expect(getAnimationGuardDuration({ animationDuration: () => 10, animationDelay: () => 10 })).toBe(
    1950,
  );
});
