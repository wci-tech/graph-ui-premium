export const WATERFALL_CHART_CONFIG = {
  defaultHeight: '400px',
  defaultBarMaxWidth: 44,
  borderWidth: 0,
  borderRadius: 4,
  barCategoryGap: '36%',
  animationDuration: 1800,
  animationThreshold: 10000,
  tooltipBorderWidth: 1,
  legend: {
    bottom: 0,
    itemWidth: 14,
    itemHeight: 10,
    itemGap: 16,
  },
  grid: {
    left: 12,
    right: 12,
    top: 24,
    bottom: 44,
    bottomWithoutLegend: 12,
  },
} as const;
