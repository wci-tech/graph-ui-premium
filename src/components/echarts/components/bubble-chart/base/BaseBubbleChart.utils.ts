import { isFinite, isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption, TooltipComponentOption } from 'echarts';
import type { AxisPointerOption } from 'echarts/types/dist/shared';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  EChartsDefinition,
  EChartsRendererOptions,
  EChartsSeriesDefinition,
} from '@/components/echarts/ECharts.types';

import type {
  BubbleChartColors,
  BubbleChartData,
  BubbleChartOptions,
  BubbleChartResolvedColors,
  BubbleSeriesDefinition,
} from '../BubbleChart.types';

import { BUBBLE_CHART_CONFIG } from './BaseBubbleChart.constants';

export type BubbleValue = [x: number, y: number, value: number];

export const resolveBubbleSizeMultiplier = (value: unknown): number =>
  isFinite(value) && value > 0 ? value : BUBBLE_CHART_CONFIG.sizeMultiplier;

export const getBubbleDiameter = (value: number, multiplier: number): number =>
  Math.sqrt(Math.max(value, 0)) * multiplier;

export const toBubbleValues = (data: readonly unknown[]): BubbleValue[] =>
  data.reduce<BubbleValue[]>((points, point) => {
    if (Array.isArray(point)) {
      const [x, y, value] = point;

      if (isFinite(x) && isFinite(y) && isFinite(value)) {
        points.push([x, y, value]);
      }
    } else if (
      isObject(point) &&
      isFinite(point['x']) &&
      isFinite(point['y']) &&
      isFinite(point['r'])
    ) {
      points.push([point['x'], point['y'], point['r']]);
    }

    return points;
  }, []);

export const getBubbleFillColor = (color: string, opacity: number): string => {
  const value = safeTrim(color);

  if (/^#[0-9a-f]{3,4}$/i.test(value)) {
    const [r, g, b] = value.slice(1);
    return getBubbleFillColor(`#${r}${r}${g}${g}${b}${b}`, opacity);
  }

  if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)) {
    return `rgba(${parseInt(value.slice(1, 3), 16)}, ${parseInt(value.slice(3, 5), 16)}, ${parseInt(value.slice(5, 7), 16)}, ${opacity})`;
  }

  const rgb = value.match(/^rgba?\(\s*([^,]+),\s*([^,]+),\s*([^,)]+)(?:,\s*[^)]+)?\)$/i);

  if (rgb) {
    return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${opacity})`;
  }

  return value;
};

export type BubbleChartResolvedSeries = EChartsSeriesDefinition &
  BubbleSeriesDefinition & {
    readonly color: string;
  };

export type BubbleChartDefinition = EChartsDefinition & {
  readonly type: 'bubble';
  readonly series: BubbleChartResolvedSeries[];
  readonly sizeMultiplier: number;
  readonly bubbleChartColors: BubbleChartResolvedColors;
};

type TooltipTrigger = 'item' | 'axis' | 'none';
type AxisPointerType = 'line' | 'shadow' | 'none' | 'cross';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const asTooltip = (value: unknown): TooltipComponentOption =>
  isObject(value) ? (value as TooltipComponentOption) : {};

const asAxisPointer = (value: unknown): AxisPointerOption =>
  isObject(value) ? (value as AxisPointerOption) : {};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[BubbleChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[BubbleChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): readonly string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveBubbleChartColors = (
  element: HTMLElement,
  colors?: BubbleChartColors,
): BubbleChartResolvedColors => {
  const styles = getComputedStyle(element);

  return {
    series:
      colors?.series && colors.series.length > 0
        ? colors.series.map((color) => resolveColor(styles, color))
        : resolveDefaultSeriesColors(styles),
    axisText: colors?.axisText
      ? resolveColor(styles, colors.axisText)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.axisText)),
    axisLine: colors?.axisLine
      ? resolveColor(styles, colors.axisLine)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.axisLine)),
    grid: colors?.grid
      ? resolveColor(styles, colors.grid)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.grid)),
    tooltipBackground: colors?.tooltipBackground
      ? resolveColor(styles, colors.tooltipBackground)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipBackground)),
    tooltipText: colors?.tooltipText
      ? resolveColor(styles, colors.tooltipText)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipText)),
    tooltipBorder: colors?.tooltipBorder
      ? resolveColor(styles, colors.tooltipBorder)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipBorder)),
  };
};

const getBubbleSeries = (
  data?: BubbleChartData,
  series?: BubbleSeriesDefinition[],
): BubbleSeriesDefinition[] => data?.series ?? data?.datasets ?? series ?? [];

const getSeriesColor = (
  item: BubbleSeriesDefinition,
  index: number,
  colors: BubbleChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (item.color) {
    return resolveColor(styles, item.color);
  }

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[BubbleChart] At least one series color is required.');
  }

  return color;
};

const resolveSeries = (
  element: HTMLElement,
  series: readonly BubbleSeriesDefinition[],
  colors: BubbleChartResolvedColors,
): BubbleChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return series.map((item, index) => ({
    ...item,
    color: getSeriesColor(item, index, colors, styles),
    ...(item.borderColor ? { borderColor: resolveColor(styles, item.borderColor) } : {}),
  }));
};

export const createBubbleChartDefinition = ({
  element,
  data,
  series,
  colors,
  sizeMultiplier,
}: {
  readonly element: HTMLElement;
  readonly data?: BubbleChartData;
  readonly series?: BubbleSeriesDefinition[];
  readonly colors: BubbleChartResolvedColors;
  readonly sizeMultiplier?: number;
}): BubbleChartDefinition => ({
  type: 'bubble',
  series: resolveSeries(element, getBubbleSeries(data, series), colors),
  sizeMultiplier: resolveBubbleSizeMultiplier(data?.sizeMultiplier ?? sizeMultiplier),
  bubbleChartColors: colors,
});

const resolveTooltipTrigger = (value: unknown, fallback: TooltipTrigger): TooltipTrigger =>
  value === 'item' || value === 'axis' || value === 'none' ? value : fallback;

const resolveAxisPointerType = (value: unknown, fallback: AxisPointerType): AxisPointerType =>
  value === 'line' || value === 'shadow' || value === 'none' || value === 'cross'
    ? value
    : fallback;

const mergeAxisOptions = ({
  generatedAxis,
  customAxis,
  title,
  boldLabels,
  fontSize,
}: {
  readonly generatedAxis: unknown;
  readonly customAxis: unknown;
  readonly title: string | undefined;
  readonly boldLabels: boolean;
  readonly fontSize: number | undefined;
}): Record<string, unknown> => {
  const generated = asRecord(generatedAxis);
  const custom = asRecord(customAxis);
  const generatedLabel = asRecord(generated['axisLabel']);
  const customLabel = asRecord(custom['axisLabel']);
  const generatedNameStyle = asRecord(generated['nameTextStyle']);
  const customNameStyle = asRecord(custom['nameTextStyle']);
  const mergeLineStyle = (key: string) => ({
    ...asRecord(generated[key]),
    ...asRecord(custom[key]),
    lineStyle: {
      ...asRecord(asRecord(generated[key])['lineStyle']),
      ...asRecord(asRecord(custom[key])['lineStyle']),
    },
  });

  return {
    ...generated,
    ...custom,
    ...(title
      ? {
          name: title,
          nameLocation: 'middle',
          nameGap: BUBBLE_CHART_CONFIG.axisTitleGap,
        }
      : {}),
    axisLine: mergeLineStyle('axisLine'),
    axisTick: mergeLineStyle('axisTick'),
    splitLine: mergeLineStyle('splitLine'),
    axisLabel: {
      ...generatedLabel,
      ...(fontSize !== undefined ? { fontSize } : {}),
      fontWeight: boldLabels ? 'bold' : 'normal',
      ...customLabel,
    },
    nameTextStyle: {
      ...generatedNameStyle,
      color: generatedLabel['color'],
      ...(fontSize !== undefined ? { fontSize } : {}),
      fontWeight: boldLabels ? 'bold' : 'normal',
      ...customNameStyle,
    },
  };
};

export const mergeBubbleChartOptions = (
  generatedOptions: EChartsOption,
  options?: BubbleChartOptions,
): EChartsRendererOptions => {
  const {
    crosshair = false,
    showLegend,
    boldLabels = false,
    boldLegends = false,
    xAxisTitle,
    yAxisTitle,
    isBoxVisible: _isBoxVisible,
    sizeMultiplier: _sizeMultiplier,
    fontSize,
    tooltip,
    legend,
    grid,
    xAxis,
    yAxis,
    series,
    ...rest
  } = options ?? {};

  const generatedTooltip = asTooltip(generatedOptions.tooltip);
  const customTooltip = asTooltip(tooltip);
  const generatedPointer = asAxisPointer(generatedTooltip.axisPointer);
  const customPointer = asAxisPointer(customTooltip.axisPointer);
  const generatedLegend = asRecord(generatedOptions.legend);
  const customLegend = asRecord(legend);
  const generatedLegendText = asRecord(generatedLegend['textStyle']);
  const customLegendText = asRecord(customLegend['textStyle']);
  const resolvedSeries = series ?? generatedOptions.series;

  return {
    ...generatedOptions,
    ...rest,
    height: options?.height ?? BUBBLE_CHART_CONFIG.height,
    grid: {
      ...asRecord(generatedOptions.grid),
      ...(showLegend === false ? { top: 16 } : {}),
      ...(xAxisTitle ? { bottom: 44 } : {}),
      ...(yAxisTitle ? { left: 44 } : {}),
      ...asRecord(grid),
    },
    legend: {
      ...generatedLegend,
      ...(showLegend !== undefined
        ? {
            show: showLegend,
          }
        : {}),
      ...customLegend,
      textStyle: {
        ...generatedLegendText,
        fontWeight: boldLegends ? 'bold' : 'normal',
        ...customLegendText,
      },
    },
    tooltip: {
      ...generatedTooltip,
      ...customTooltip,
      textStyle: {
        ...generatedTooltip.textStyle,
        ...customTooltip.textStyle,
      },
      trigger: crosshair
        ? 'axis'
        : resolveTooltipTrigger(
            customTooltip.trigger,
            resolveTooltipTrigger(generatedTooltip.trigger, 'item'),
          ),
      axisPointer: {
        ...generatedPointer,
        ...customPointer,
        show: crosshair,
        type: crosshair
          ? 'cross'
          : resolveAxisPointerType(
              customPointer.type,
              resolveAxisPointerType(generatedPointer.type, 'line'),
            ),
        snap: true,
      },
    },
    xAxis: mergeAxisOptions({
      generatedAxis: generatedOptions.xAxis,
      customAxis: xAxis,
      title: xAxisTitle,
      boldLabels,
      fontSize: fontSize?.x,
    }),
    yAxis: mergeAxisOptions({
      generatedAxis: generatedOptions.yAxis,
      customAxis: yAxis,
      title: yAxisTitle,
      boldLabels,
      fontSize: fontSize?.y,
    }),
    ...(resolvedSeries !== undefined
      ? {
          series: resolvedSeries,
        }
      : {}),
  };
};
