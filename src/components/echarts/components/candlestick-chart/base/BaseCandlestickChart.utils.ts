import { isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption, TooltipComponentOption } from 'echarts';
import type { AxisPointerOption } from 'echarts/types/dist/shared';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { EChartsRendererOptions } from '@/components/echarts/ECharts.types';

import type {
  CandlestickChartColors,
  CandlestickChartData,
  CandlestickChartOptions,
  CandlestickChartPoint,
  CandlestickChartResolvedColors,
} from '../CandlestickChart.types';

import { CANDLESTICK_CHART_CONFIG } from './BaseCandlestickChart.constants';

export interface CandlestickChartDefinition {
  readonly type: 'candlestick';
  readonly labels: string[];
  readonly series: ReadonlyArray<CandlestickChartPoint>;
  readonly timeUnit?: CandlestickChartOptions['timeUnit'];
  readonly candlestickChartColors: CandlestickChartResolvedColors;
}

type TooltipTrigger = 'item' | 'axis' | 'none';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const asTooltip = (value: unknown): TooltipComponentOption =>
  isObject(value) ? (value as TooltipComponentOption) : {};

const asAxisPointer = (value: unknown): AxisPointerOption =>
  isObject(value) ? (value as AxisPointerOption) : {};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[CandlestickChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[CandlestickChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveTokenColor = (
  styles: CSSStyleDeclaration,
  variableName: string,
  override?: string,
): string => resolveColor(styles, override ?? resolveCssVariable(styles, variableName));

export const resolveCandlestickChartColors = (
  element: HTMLElement,
  colors?: CandlestickChartColors,
): CandlestickChartResolvedColors => {
  const styles = getComputedStyle(element);

  const up = resolveTokenColor(styles, CHART_COLOR_VARIABLES[2], colors?.up);
  const down = resolveTokenColor(styles, CHART_COLOR_VARIABLES[4], colors?.down);
  const unchanged = resolveTokenColor(styles, CHART_TOKEN_VARIABLES.axisText, colors?.unchanged);

  return {
    up,
    down,
    unchanged,
    volumeUp: resolveColor(styles, colors?.volumeUp ?? up),
    volumeDown: resolveColor(styles, colors?.volumeDown ?? down),
    axisText: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.axisText, colors?.axisText),
    axisLine: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.axisLine, colors?.axisLine),
    grid: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.grid, colors?.grid),
    crosshair: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.axisText, colors?.crosshair),
    crosshairLabelBackground: resolveTokenColor(
      styles,
      CHART_TOKEN_VARIABLES.tooltipBackground,
      colors?.crosshairLabelBackground,
    ),
    crosshairLabelText: resolveTokenColor(
      styles,
      CHART_TOKEN_VARIABLES.tooltipText,
      colors?.crosshairLabelText,
    ),
    tooltipBackground: resolveTokenColor(
      styles,
      CHART_TOKEN_VARIABLES.tooltipBackground,
      colors?.tooltipBackground,
    ),
    tooltipText: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.tooltipText, colors?.tooltipText),
    tooltipBorder: resolveTokenColor(
      styles,
      CHART_TOKEN_VARIABLES.tooltipBorder,
      colors?.tooltipBorder,
    ),
  };
};

export const createCandlestickChartDefinition = ({
  data,
  colors,
  timeUnit,
}: {
  readonly data: CandlestickChartData;
  readonly colors: CandlestickChartResolvedColors;
  readonly timeUnit?: CandlestickChartOptions['timeUnit'];
}): CandlestickChartDefinition => ({
  type: 'candlestick',
  labels:
    data.labels.length === data.series.length
      ? [...data.labels]
      : data.series.map((point) =>
          point.t instanceof Date ? String(point.t.toJSON() ?? point.t) : String(point.t),
        ),
  series: data.series,
  ...(timeUnit !== undefined ? { timeUnit } : {}),
  candlestickChartColors: colors,
});

const resolveTooltipTrigger = (value: unknown, fallback: TooltipTrigger): TooltipTrigger =>
  value === 'item' || value === 'axis' || value === 'none' ? value : fallback;

const getAxes = <T>(axis: T | T[] | undefined): T[] =>
  axis === undefined ? [] : Array.isArray(axis) ? axis : [axis];

const mergeAxes = <T extends { axisLabel?: object }>(
  generated: T | T[] | undefined,
  custom: T | T[] | undefined,
  boldLabels: boolean,
  fontSize: number | undefined,
): T[] => {
  const generatedAxes = getAxes(generated);
  const customAxes = getAxes(custom);

  return Array.from({ length: Math.max(generatedAxes.length, customAxes.length) }).flatMap(
    (_, index) => {
      const base = generatedAxes[index] ?? customAxes[index];

      if (!base) {
        return [];
      }

      const override = customAxes[index];
      const baseRecord = asRecord(base);
      const overrideRecord = asRecord(override);

      const mergeLineStyle = (key: string) => ({
        ...asRecord(baseRecord[key]),
        ...asRecord(overrideRecord[key]),
        lineStyle: {
          ...asRecord(asRecord(baseRecord[key])['lineStyle']),
          ...asRecord(asRecord(overrideRecord[key])['lineStyle']),
        },
      });

      return [
        {
          ...base,
          ...override,
          axisLine: mergeLineStyle('axisLine'),
          axisTick: mergeLineStyle('axisTick'),
          splitLine: mergeLineStyle('splitLine'),
          axisLabel: {
            ...base.axisLabel,
            fontWeight: boldLabels ? 'bold' : 'normal',
            ...(fontSize !== undefined ? { fontSize } : {}),
            ...override?.axisLabel,
          },
        },
      ];
    },
  );
};

export const mergeCandlestickChartOptions = (
  generatedOptions: EChartsOption,
  options?: CandlestickChartOptions,
): EChartsRendererOptions => {
  const {
    crosshair,
    showLegend,
    boldLabels = false,
    boldLegends = false,
    isBoxVisible: _isBoxVisible,
    fontSize,
    timeUnit: _timeUnit,
    chartBackground,
    tooltip,
    legend,
    axisPointer,
    grid,
    xAxis,
    yAxis,
    ...rest
  } = options ?? {};

  const generatedTooltip = asTooltip(generatedOptions.tooltip);
  const customTooltip = asTooltip(tooltip);
  const generatedTooltipPointer = asAxisPointer(generatedTooltip.axisPointer);
  const customTooltipPointer = asAxisPointer(customTooltip.axisPointer);
  const generatedAxisPointer = asRecord(generatedOptions.axisPointer);
  const customAxisPointer = asRecord(axisPointer);
  const generatedLegend = asRecord(generatedOptions.legend);
  const customLegend = asRecord(legend);

  const legendVisible = showLegend ?? customLegend['show'] ?? generatedLegend['show'] ?? false;

  const crosshairEnabled =
    crosshair ??
    (customAxisPointer['show'] !== false &&
      customTooltipPointer.show !== false &&
      customTooltipPointer.type !== 'none');

  const hasSeparateVolumeGrid = Array.isArray(grid) && grid.length > 1;

  const defaultGrid = {
    ...asRecord(generatedOptions.grid),
    top: legendVisible
      ? CANDLESTICK_CHART_CONFIG.gridTopWithLegend
      : CANDLESTICK_CHART_CONFIG.grid.top,
  };

  const resolvedGrid = Array.isArray(grid)
    ? grid.map((item, index) => ({
        ...(hasSeparateVolumeGrid
          ? index === 0
            ? CANDLESTICK_CHART_CONFIG.priceGrid
            : index === 1
              ? CANDLESTICK_CHART_CONFIG.volumeGrid
              : {}
          : defaultGrid),
        containLabel: true,
        ...item,
      }))
    : { ...defaultGrid, ...grid };

  return {
    ...generatedOptions,
    ...rest,
    height:
      options?.height ?? `var(--candlestick-chart-height, ${CANDLESTICK_CHART_CONFIG.height}px)`,
    ...(chartBackground !== undefined
      ? {
          chartBackground,
          ...(!safeTrim(chartBackground).startsWith('var(')
            ? { backgroundColor: options?.backgroundColor ?? chartBackground }
            : {}),
        }
      : {}),
    grid: resolvedGrid,
    legend: {
      ...generatedLegend,
      ...customLegend,
      ...(showLegend !== undefined ? { show: showLegend } : {}),
      textStyle: {
        ...asRecord(generatedLegend['textStyle']),
        fontWeight: boldLegends ? 'bold' : 'normal',
        ...asRecord(customLegend['textStyle']),
      },
    },
    tooltip: {
      ...generatedTooltip,
      ...customTooltip,
      textStyle: {
        ...generatedTooltip.textStyle,
        ...customTooltip.textStyle,
      },
      trigger: resolveTooltipTrigger(customTooltip.trigger, 'axis'),
      axisPointer: {
        ...generatedTooltipPointer,
        ...customTooltipPointer,
        lineStyle: {
          ...generatedTooltipPointer.lineStyle,
          ...customTooltipPointer.lineStyle,
        },
        crossStyle: {
          ...asRecord(asRecord(generatedTooltipPointer)['crossStyle']),
          ...asRecord(asRecord(customTooltipPointer)['crossStyle']),
        },
        label: {
          ...generatedTooltipPointer.label,
          ...customTooltipPointer.label,
        },
        show: crosshairEnabled,
        type: crosshairEnabled ? (customTooltipPointer.type ?? 'cross') : 'none',
      },
    },
    axisPointer: {
      ...generatedAxisPointer,
      ...customAxisPointer,
      label: {
        ...asRecord(generatedAxisPointer['label']),
        ...asRecord(customAxisPointer['label']),
      },
      show: crosshairEnabled,
    },
    xAxis: mergeAxes(
      getAxes(generatedOptions.xAxis).map((axis, index) =>
        hasSeparateVolumeGrid && index === 1
          ? {
              ...axis,
              gridIndex: 1,
              axisPointer: {
                ...axis.axisPointer,
                label: {
                  ...axis.axisPointer?.label,
                  show: true,
                },
              },
              axisLabel: {
                ...axis.axisLabel,
                show: true,
              },
              axisLine: {
                ...axis.axisLine,
                show: true,
              },
            }
          : axis,
      ),
      xAxis,
      boldLabels,
      fontSize?.x,
    ) as unknown as NonNullable<EChartsOption['xAxis']>,
    yAxis: mergeAxes(
      getAxes(generatedOptions.yAxis).map((axis, index) =>
        hasSeparateVolumeGrid && index === 1
          ? { ...axis, gridIndex: 1, max: 'dataMax' as const }
          : axis,
      ),
      yAxis,
      boldLabels,
      fontSize?.y,
    ),
  };
};
