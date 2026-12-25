import { expect, it } from 'vitest';
import {
  getEChartsAlphaColor,
  DEFAULT_POINT_HALO_CONFIG,
} from '@/components/echarts/utils/EChartsPointHalo.utils';
it.each([
  ['#ff0080', 0.5, 'rgba(255, 0, 128, 0.5)'],
  ['#abc', 2, 'rgba(170, 187, 204, 1)'],
  ['rgb(1, 2, 3)', -1, 'rgba(1, 2, 3, 0)'],
  ['rgba(1, 2, 3, 0.2)', 0.5, 'rgba(1, 2, 3, 0.5)'],
  ['red', 0.5, 'red'],
] as const)('converts %s', (color, alpha, expected) =>
  expect(getEChartsAlphaColor(color, alpha)).toBe(expected),
);
it('exports defaults', () =>
  expect(DEFAULT_POINT_HALO_CONFIG).toEqual({
    pointSize: 12,
    haloRadius: 10,
    haloOpacity: 0.3,
    hoverScale: 1.35,
  }));
