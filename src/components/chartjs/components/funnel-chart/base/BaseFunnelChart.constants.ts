/** Default dimensions, label, legend and animation configuration. */
export const FUNNEL_CHART_CONFIG = {
  name: 'Funnel',
  defaultHeight: '400px',
  animationDuration: 1800,
  borderWidth: 2,
  hoverOffset: 0,
  labelFontSize: 13,
  labelLineHeight: 16,
  legendFontSize: 12,
  legendBoxWidth: 14,
  legendBoxHeight: 10,
  legendPadding: 16,
  crosshairWidth: 1,
  crosshairDash: [4, 4],
  layoutPadding: {
    left: 15,
    right: 15,
    top: 12,
    bottom: 12,
  },
} as const;
