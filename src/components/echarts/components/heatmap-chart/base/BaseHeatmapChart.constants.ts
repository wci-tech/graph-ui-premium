export const HEATMAP_CHART_CONFIG = {
  defaultHeight: '400px',
  animationDuration: 1800,
  minValue: 0,
  maxValue: 100,
  cellGap: 3,
  cellBorderRadius: 4,
  cellMinSizeRatio: 0.45,
  minCellSizeRatio: 0.1,
  minCellOpacity: 0.18,
  labelFontSize: 12,
  crosshairWidth: 1,
  crosshairDash: [4, 4] as const,
  tooltipBorderWidth: 1,
  grid: {
    left: 10,
    right: 20,
    top: 10,
    bottom: 60,
  },
  visualMap: {
    bottom: 0,
  },
} as const;
