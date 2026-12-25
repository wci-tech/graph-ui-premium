/**
 * Default dimensions, stacking, legend and animation configuration.
 */
export const STACKED_BAR_CHART_CONFIG = {
  defaultHeight: '400px',
  stackId: 'total',
  borderWidth: 1,
  maxBarWidth: 44,
  borderRadius: 6,
  animationDuration: 1800,
  legend: {
    bottom: 0,
    itemWidth: 14,
    itemHeight: 10,
    itemGap: 16,
  },
  grid: {
    bottomWithoutLegend: 12,
    vertical: {
      left: 8,
      right: 12,
      top: 12,
      bottom: 44,
    },
    horizontal: {
      left: 12,
      right: 12,
      top: 12,
      bottom: 44,
    },
  },
} as const;
