export const CANDLESTICK_CHART_CONFIG = {
  height: 450,
  volumeScaleMultiplier: 4,
  volumeBarWidth: '81%',
  legendTop: 8,
  legendItemGap: 16,
  grid: {
    left: '3%',
    right: '4%',
    top: 16,
    bottom: 12,
  },
  gridTopWithLegend: 52,
  priceGrid: {
    left: '3%',
    right: '4%',
    top: '8%',
    height: '68%',
  },
  volumeGrid: {
    left: '3%',
    right: '4%',
    top: '78%',
    height: '14%',
  },
} as const;
