export const GAUGE_METER_CONFIG = {
  height: 360,
  animationDuration: 1200,
  min: 0,
  max: 100,
  startAngle: 180,
  endAngle: 0,
  splitNumber: 10,
  radius: '90%',
  layoutPadding: 16,
  scoreSpace: 80,
  scoreValueOffset: 22,
  scoreLabelOffset: 53,
  center: ['50%', '60%'] as [string, string],
  fullDialCenter: ['50%', '50%'] as [string, string],

  axisLineWidth: 22,

  axisTickDistance: 5,
  axisTickLength: 3,
  axisTickWidth: 1,

  splitLineDistance: 5,
  splitLineLength: 7,
  splitLineWidth: 1.5,

  axisLabelDistance: 25,
  axisLabelFontSize: 12,

  pointerLength: '58%',
  pointerWidth: 6,
  anchorSize: 10,

  detailOffsetCenter: [0, '40%'] as [number, string],
  detailFontSize: 32,

  titleOffsetCenter: [0, '62%'] as [number, string],
  titleFontSize: 14,

  segmentLabelFontSize: 12,
} as const;
