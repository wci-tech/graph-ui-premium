export const BUBBLE_CHART_CONFIG = {
  height: 400,
  sizeMultiplier: 5,
  defaultSymbolSize: 12,
  backgroundOpacity: 0.53,
  borderWidth: 2,
  shadowBlur: 10,
  animationDuration: 1800,
  legend: {
    top: 8,
    itemWidth: 12,
    itemHeight: 12,
    itemGap: 16,
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: 12,
    top: 52,
  },
  axisTitleGap: 34,
} as const;
