export const SCATTER_LINE_CHART_CONFIG = {
  defaultHeight: '400px',
  lineWidth: 2,
  pointRadius: 5,
  pointHoverRadius: 8,
  haloRadius: 10,
  haloOpacity: 0.3,
  basicSmoothness: false,
  smoothSmoothness: 0.35,
  animationDuration: 1800,
  legend: {
    bottom: 8,
    itemWidth: 12,
    itemHeight: 12,
    itemGap: 16,
  },
  grid: {
    left: 12,
    right: 16,
    top: 16,
    bottom: 48,
    bottomWithoutLegend: 16,
  },
} as const;
