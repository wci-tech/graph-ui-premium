import { describe, it, expect, vi, afterEach } from 'vitest';
afterEach(() => vi.restoreAllMocks());
import type { Chart } from 'chart.js';
import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';
it('adds spacing only to visible top legends', () => {
  LegendSpacingPlugin.beforeInit?.({} as Chart, {}, {});
  const legend = { height: 10, options: { display: true, position: 'top' }, fit: vi.fn() };
  const original = legend.fit;
  LegendSpacingPlugin.beforeInit?.({ legend } as unknown as Chart, {}, {});
  legend.fit();
  expect(legend.height).toBe(26);
  legend.options.position = 'bottom';
  legend.fit();
  expect(legend.height).toBe(26);
  legend.options.display = false;
  legend.fit();
  expect(legend.height).toBe(26);
  expect(original).toHaveBeenCalledTimes(3);
});
