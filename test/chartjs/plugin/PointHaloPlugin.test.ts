import { afterEach, expect, it, vi } from 'vitest';

import { PointElement, type Chart } from 'chart.js';

import {
  createPointHaloPlugin,
  PointHaloPlugin,
} from '@/components/chartjs/plugin/PointHaloPlugin';

afterEach(() => {
  vi.restoreAllMocks();
});

it('guards invalid points and draws valid halos', () => {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
  };

  const getActiveElements = vi.fn<() => { element: unknown }[]>(() => []);

  const chart = { ctx, getActiveElements } as unknown as Chart;

  const draw = (plugin = PointHaloPlugin) =>
    plugin.beforeDatasetsDraw?.(chart, { cancelable: true }, {});

  draw(createPointHaloPlugin({ enabled: false }));
  draw(createPointHaloPlugin({ radiusOffset: -1 }));
  draw(createPointHaloPlugin({ opacity: -1 }));
  draw();

  const point = (overrides: object = {}) =>
    Object.assign(new PointElement({}), {
      x: 10,
      y: 20,
      skip: false,
      options: {
        radius: 3,
        backgroundColor: 'red',
      },
      ...overrides,
    });

  getActiveElements.mockReturnValue(
    [
      {},
      point({ skip: true }),
      point({ x: NaN }),
      point({ y: NaN }),
      point({ options: { radius: 0 } }),
      point(),
    ].map((element) => ({ element })),
  );

  draw();

  expect(ctx.arc).toHaveBeenCalledTimes(1);
  expect(ctx.arc).toHaveBeenCalledWith(10, 20, 9, 0, Math.PI * 2);

  draw(createPointHaloPlugin({ radiusOffset: 2, opacity: 2 }));

  expect(ctx.arc).toHaveBeenLastCalledWith(
    10,
    20,
    5,
    0,
    Math.PI * 2,
  );
});