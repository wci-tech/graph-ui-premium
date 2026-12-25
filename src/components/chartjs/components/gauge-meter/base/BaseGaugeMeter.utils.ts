import { isFinite, isObject, isString, safeTrim } from '@wci-tech/core-ui-premium';
import type { ArcElement, Chart, Plugin } from 'chart.js';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { ChartJSData, ChartJSOptions } from '@/components/chartjs/ChartJS.types';

import type {
  GaugeMeterColors,
  GaugeMeterOptions,
  GaugeMeterResolvedColors,
} from '../GaugeMeter.types';

import { GAUGE_METER_CONFIG } from './BaseGaugeMeter.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const getRecordConfig = (
  source: Record<string, unknown> | undefined,
  key: string,
): Record<string, unknown> => {
  const value = source?.[key];

  return isObject(value) ? value : {};
};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[GaugeMeter] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

const resolveColor = (styles: CSSStyleDeclaration, color: string): string => {
  const normalizedColor = safeTrim(color);
  const match = normalizedColor.match(CSS_VARIABLE_PATTERN);

  if (!match) {
    return normalizedColor;
  }

  const variableName = match[1];

  if (!variableName) {
    return normalizedColor;
  }

  const resolvedColor = safeTrim(styles.getPropertyValue(variableName));

  if (resolvedColor) {
    return resolveColor(styles, resolvedColor);
  }

  const fallback = safeTrim(match[2]);

  if (fallback) {
    return resolveColor(styles, fallback);
  }

  throw new Error(`[GaugeMeter] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveTokenColor = (
  styles: CSSStyleDeclaration,
  color: string | undefined,
  variableName: string,
): string =>
  color
    ? resolveColor(styles, color)
    : resolveColor(styles, resolveCssVariable(styles, variableName));

const resolveSeriesColors = (styles: CSSStyleDeclaration, colors?: string[]): string[] =>
  colors?.length
    ? colors.map((color) => resolveColor(styles, color))
    : CHART_COLOR_VARIABLES.map((variableName) =>
        resolveColor(styles, resolveCssVariable(styles, variableName)),
      );

export const resolveGaugeMeterColors = (
  element: HTMLElement,
  colors?: GaugeMeterColors,
): GaugeMeterResolvedColors => {
  const styles = getComputedStyle(element);

  return {
    series: resolveSeriesColors(styles, colors?.series),
    needle: resolveTokenColor(styles, colors?.needle, CHART_TOKEN_VARIABLES.axisText),
    label: resolveTokenColor(styles, colors?.label, CHART_TOKEN_VARIABLES.axisText),
    score: resolveTokenColor(styles, colors?.score, CHART_TOKEN_VARIABLES.axisText),
    scoreLabel: resolveTokenColor(styles, colors?.scoreLabel, CHART_TOKEN_VARIABLES.axisText),
    axisLine: resolveTokenColor(styles, colors?.axisLine, CHART_TOKEN_VARIABLES.grid),
    tooltipBackground: resolveTokenColor(
      styles,
      colors?.tooltipBackground,
      CHART_TOKEN_VARIABLES.tooltipBackground,
    ),
    tooltipText: resolveTokenColor(styles, colors?.tooltipText, CHART_TOKEN_VARIABLES.tooltipText),
    tooltipBorder: resolveTokenColor(
      styles,
      colors?.tooltipBorder,
      CHART_TOKEN_VARIABLES.tooltipBorder,
    ),
  };
};

/** Resolves the total of the finite, non-negative segment widths. */
export const getGaugeMeterTotal = (data: number[]): number =>
  data.reduce((total, value) => total + (isFinite(value) ? Math.max(0, value) : 0), 0);

/** Resolves the numeric range independently of the proportional segment widths. */
export const resolveGaugeMeterRange = (data: number[], min?: number, max?: number) => {
  const lower = isFinite(min) ? min : GAUGE_METER_CONFIG.min;
  const total = getGaugeMeterTotal(data);
  const fallback = lower + (isFinite(total) && total > 0 ? total : GAUGE_METER_CONFIG.max);
  const upper = isFinite(max) && max > lower ? max : fallback;

  return { min: lower, max: upper };
};

/** Resolves the displayed value, preserving zero and clamping to the configured range. */
export const resolveGaugeMeterValue = (
  data: number[],
  value?: number,
  max?: number,
  min?: number,
): number => {
  const range = resolveGaugeMeterRange(data, min, max);
  const candidate = value ?? data[0] ?? range.min;
  const resolved = isFinite(candidate) ? candidate : range.min;

  return Math.min(Math.max(resolved, range.min), range.max);
};

const getFirstArc = (chart: Chart<'doughnut'>): ArcElement | undefined =>
  chart.getDatasetMeta(0).data[0] as ArcElement | undefined;

/** Maps finite segment widths to the doughnut renderer; empty data uses a neutral track. */
export const createGaugeMeterData = ({
  labels,
  data,
  colors,
}: {
  readonly labels: string[];
  readonly data: number[];
  readonly colors: GaugeMeterResolvedColors;
}): ChartJSData => {
  const hasData = getGaugeMeterTotal(data) > 0;
  const values = hasData ? data.map((value) => (isFinite(value) ? Math.max(0, value) : 0)) : [1];
  const backgroundColor = hasData
    ? values.map((_, index) => colors.series[index % colors.series.length])
    : [colors.axisLine];

  return {
    labels: hasData ? Array.from(labels) : [''],
    datasets: [
      {
        label: 'Gauge',
        data: values,
        backgroundColor,
        borderColor: 'transparent',
        borderWidth: 0,
        hoverBorderWidth: 0,
        hoverOffset: 0,
        spacing: 0,
      },
    ],
  } as unknown as ChartJSData;
};

/** Converts the shared angular options to Chart.js rotation and circumference. */
const resolveAngles = (options?: GaugeMeterOptions) => {
  const start = isFinite(options?.startAngle) ? options.startAngle : GAUGE_METER_CONFIG.startAngle;
  const end = isFinite(options?.endAngle) ? options.endAngle : GAUGE_METER_CONFIG.endAngle;
  const difference = start - end;
  const sweep = Math.min(
    360,
    difference > 0 ? difference : ((difference % 360) + 360) % 360 || 360,
  );

  return { rotation: 90 - start, sweep };
};

/** Builds native options while reserving room for the existing HTML score. */
export const createGaugeMeterOptions = ({
  options,
  colors,
  value,
  label,
}: {
  readonly options?: GaugeMeterOptions;
  readonly colors: GaugeMeterResolvedColors;
  readonly value: number;
  readonly label: string;
}): ChartJSOptions => {
  const optionRecord = isObject(options) ? options : undefined;
  const pluginOptions = getRecordConfig(optionRecord, 'plugins');
  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');
  const datalabelsConfig = getRecordConfig(pluginOptions, 'datalabels');
  const layoutConfig = getRecordConfig(optionRecord, 'layout');
  const { rotation, sweep } = resolveAngles(options);
  const radius = optionRecord?.['radius'];
  const height = options?.height ?? `var(--gauge-meter-height, ${GAUGE_METER_CONFIG.height}px)`;
  const plotHeight =
    typeof height === 'number'
      ? Math.max(120, height - GAUGE_METER_CONFIG.scoreSpace)
      : `calc(${height} - ${GAUGE_METER_CONFIG.scoreSpace}px)`;

  return {
    ...options,
    height: plotHeight,
    responsive: true,
    maintainAspectRatio: false,
    rotation,
    circumference: sweep,
    cutout: options?.cutout ?? GAUGE_METER_CONFIG.cutout,
    ...{
      radius: typeof radius === 'number' || isString(radius) ? radius : GAUGE_METER_CONFIG.radius,
    },
    layout: {
      padding: GAUGE_METER_CONFIG.layoutPadding,
      ...layoutConfig,
    },
    scales: {
      x: {
        display: false,
        grid: { display: false },
        border: { display: false },
        ticks: { display: false },
      },
      y: {
        display: false,
        grid: { display: false },
        border: { display: false },
        ticks: { display: false },
      },
    },
    plugins: {
      ...pluginOptions,
      legend: { display: false, ...legendConfig },
      tooltip: {
        backgroundColor: colors.tooltipBackground,
        titleColor: colors.tooltipText,
        bodyColor: colors.tooltipText,
        borderColor: colors.tooltipBorder,
        borderWidth: 1,
        displayColors: false,
        enabled: pluginOptions['tooltip'] !== false,
        ...tooltipConfig,
        callbacks: {
          title: () => '',
          label: () => `${label}: ${value}${options?.unit ?? ''}`,
          ...getRecordConfig(tooltipConfig, 'callbacks'),
        },
      },
      datalabels: { ...datalabelsConfig, display: false },
    },
  };
};

interface GaugeMeterPluginConfig {
  readonly data: number[];
  readonly value: number;
  readonly colors: GaugeMeterResolvedColors;
  readonly options?: GaugeMeterOptions;
}

const resolveCanvasColor = (chart: Chart<'doughnut'>, color: string): string =>
  resolveColor(getComputedStyle(chart.canvas), color);

const getDial = (chart: Chart<'doughnut'>, config: GaugeMeterPluginConfig) => {
  const arc = getFirstArc(chart);

  if (!arc || arc.outerRadius <= 0) return undefined;

  const { rotation, sweep } = resolveAngles(config.options);
  const start = ((rotation - 90) * Math.PI) / 180;
  const circumference = (sweep * Math.PI) / 180;
  const range = resolveGaugeMeterRange(config.data, config.options?.min, config.options?.max);

  return { arc, start, circumference, range };
};

/** Draws a pointer from the actual arc center and follows native doughnut reveal progress. */
const createNeedlePlugin = (
  getConfig: () => GaugeMeterPluginConfig | undefined,
): Plugin<'doughnut'> => ({
  id: 'gaugeNeedle',
  afterDatasetsDraw(chart) {
    const config = getConfig();

    if (!config) return;

    const dial = getDial(chart, config);

    if (!dial) return;

    const { arc, start, circumference, range } = dial;
    const currentSweep = chart
      .getDatasetMeta(0)
      .data.reduce((total, item) => total + Math.abs((item as ArcElement).circumference ?? 0), 0);
    const progress = Math.min(1, currentSweep / circumference);
    const ratio = (config.value - range.min) / (range.max - range.min);
    const angle = start + circumference * Math.max(0, Math.min(1, ratio)) * progress;
    const requestedLength = Number.parseFloat(config.options?.pointerLength ?? '');
    const lengthRatio = isFinite(requestedLength)
      ? Math.max(0, Math.min(100, requestedLength)) / 100
      : GAUGE_METER_CONFIG.needleLengthRatio;
    const needleLength = arc.outerRadius * lengthRatio;
    const halfWidth =
      Math.max(0, config.options?.pointerWidth ?? GAUGE_METER_CONFIG.needleWidth) / 2;
    const { ctx } = chart;

    ctx.save();
    ctx.translate(arc.x, arc.y);
    ctx.rotate(angle);
    ctx.fillStyle = config.colors.needle;
    ctx.beginPath();
    ctx.moveTo(-halfWidth, 0);
    ctx.lineTo(0, -halfWidth);
    ctx.lineTo(needleLength, 0);
    ctx.lineTo(0, halfWidth);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, GAUGE_METER_CONFIG.pivotRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
});

/** Draws major and minor ticks inside the arc, with adaptive numeric-label density. */
const createScalePlugin = (
  getConfig: () => GaugeMeterPluginConfig | undefined,
): Plugin<'doughnut'> => ({
  id: 'gaugeScale',
  afterDraw(chart) {
    const config = getConfig();

    if (!config || config.options?.showBoundaryLabels === false) return;

    const dial = getDial(chart, config);

    if (!dial) return;

    const { arc, start, circumference, range } = dial;
    const { ctx } = chart;
    const color = config.options?.boundaryLabelColor
      ? resolveCanvasColor(chart, config.options.boundaryLabelColor)
      : config.colors.label;
    const requested = config.options?.splitNumber ?? GAUGE_METER_CONFIG.scaleDivisions;
    const divisions = isFinite(requested)
      ? Math.max(1, Math.min(100, Math.round(requested)))
      : GAUGE_METER_CONFIG.scaleDivisions;
    const tickRadius = Math.max(0, arc.innerRadius - GAUGE_METER_CONFIG.scaleTickDistance);
    const labelRadius = Math.max(0, tickRadius - GAUGE_METER_CONFIG.scaleLabelDistance);
    const format = (value: number) => String(Number(value.toPrecision(6)));

    ctx.save();
    ctx.font = `400 ${GAUGE_METER_CONFIG.scaleLabelFontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    const labelWidth = Math.max(
      ctx.measureText(format(range.min)).width,
      ctx.measureText(format(range.max)).width,
    );
    const labelStep = Math.max(
      1,
      Math.ceil((labelWidth + 8) / Math.max(1, (labelRadius * circumference) / divisions)),
    );

    const tickCount = divisions * 4;

    for (let index = 0; index <= tickCount; index += 1) {
      if (index === tickCount && circumference >= Math.PI * 2 - 0.001) continue;

      const angle = start + (circumference * index) / tickCount;
      const major = index % 4 === 0;
      const length = major
        ? GAUGE_METER_CONFIG.scaleTickLength
        : GAUGE_METER_CONFIG.scaleMinorTickLength;

      ctx.lineWidth = major
        ? GAUGE_METER_CONFIG.scaleTickWidth
        : GAUGE_METER_CONFIG.scaleMinorTickWidth;
      ctx.beginPath();
      ctx.moveTo(arc.x + Math.cos(angle) * tickRadius, arc.y + Math.sin(angle) * tickRadius);
      ctx.lineTo(
        arc.x + Math.cos(angle) * Math.max(0, tickRadius - length),
        arc.y + Math.sin(angle) * Math.max(0, tickRadius - length),
      );
      ctx.stroke();

      const division = index / 4;
      const showLabel =
        major &&
        (division === 0 ||
          division === divisions ||
          (division % labelStep === 0 && divisions - division >= labelStep));

      if (showLabel) {
        const value = range.min + ((range.max - range.min) * division) / divisions;

        ctx.fillText(
          format(value),
          arc.x + Math.cos(angle) * labelRadius,
          arc.y + Math.sin(angle) * labelRadius,
        );
      }
    }

    ctx.restore();
  },
});

/** Draws cumulative segment boundaries in the configured numeric range. */
const createSegmentLabelsPlugin = (
  getConfig: () => GaugeMeterPluginConfig | undefined,
): Plugin<'doughnut'> => ({
  id: 'gaugeSegmentLabels',
  afterDraw(chart) {
    const config = getConfig();

    if (!config || config.options?.showSegmentLabels !== true) return;

    const dial = getDial(chart, config);
    const total = getGaugeMeterTotal(config.data);

    if (!dial || total <= 0) return;

    const { arc, start, circumference, range } = dial;
    const { ctx } = chart;
    const color = config.options?.segmentLabelColor
      ? resolveCanvasColor(chart, config.options.segmentLabelColor)
      : config.colors.label;
    const radius = Math.max(
      0,
      arc.innerRadius - (config.options.showBoundaryLabels === false ? 16 : 42),
    );
    let cumulative = 0;

    ctx.save();
    ctx.font = `600 ${GAUGE_METER_CONFIG.segmentLabelFontSize}px sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    config.data.forEach((segment, index) => {
      if (!isFinite(segment) || segment <= 0) return;

      cumulative += segment;

      if (index === config.data.length - 1 || cumulative >= total) return;

      const ratio = cumulative / total;
      const angle = start + circumference * ratio;
      const value = range.min + (range.max - range.min) * ratio;

      ctx.fillText(
        String(Number(value.toPrecision(6))),
        arc.x + Math.cos(angle) * radius,
        arc.y + Math.sin(angle) * radius,
      );
    });

    ctx.restore();
  },
});

/** Creates stable native plugins that read the latest gauge options on each draw. */
export const createGaugeMeterPlugins = (
  getConfig: () => GaugeMeterPluginConfig | undefined,
): Plugin<'doughnut'>[] => [
  createNeedlePlugin(getConfig),
  createScalePlugin(getConfig),
  createSegmentLabelsPlugin(getConfig),
];
