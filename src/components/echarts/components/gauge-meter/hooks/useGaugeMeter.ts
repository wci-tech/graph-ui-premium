import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';
import type { EChartsOption, GaugeSeriesOption } from 'echarts';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import { GAUGE_METER_CONFIG } from '../base/BaseGaugeMeter.constants';
import {
  createGaugeMeterDefinition,
  type GaugeMeterDefinition,
  mergeGaugeMeterOptions,
  resolveGaugeMeterColors,
} from '../base/BaseGaugeMeter.utils';
import type {
  GaugeMeterHookProps,
  GaugeMeterHookReturn,
  GaugeMeterOptions,
  GaugeMeterResolvedColors,
  GaugeMeterWrapperProps,
} from '../GaugeMeter.types';

/**
 * Resolves the configured pixel height without changing custom CSS heights.
 *
 * @param element - Gauge Meter wrapper element.
 * @param options - Gauge Meter configuration.
 * @returns The resolved height in pixels.
 */
const resolveGaugeHeight = (element: HTMLElement, options?: GaugeMeterOptions): number => {
  const height =
    options?.height ??
    (getComputedStyle(element).getPropertyValue('--gauge-meter-height').trim() ||
      GAUGE_METER_CONFIG.height);

  if (typeof height === 'number') return height;

  return /^\d+(?:\.\d+)?px$/.test(height.trim()) ? Number.parseFloat(height) : 0;
};

/**
 * Matches Chart.js's available dial area for the standard 180° and 270° layouts.
 *
 * ECharts measures percentage radii against half the smallest viewport dimension.
 * Chart.js measures a partial doughnut against its visible arc bounds, reserving
 * space below the plot for the score.
 *
 * Explicit native center and radius overrides retain their native behavior.
 *
 * @param generated - Generated ECharts configuration.
 * @param options - Consumer-provided Gauge Meter options.
 * @param width - Available chart width.
 * @param height - Available chart height.
 * @returns ECharts options with aligned gauge dimensions.
 */
const alignGaugeLayout = (
  generated: EChartsOption,
  options: GaugeMeterOptions | undefined,
  width: number,
  height: number,
): EChartsOption => {
  const series = generated.series;

  if (
    !Array.isArray(series) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height < 200 ||
    options?.center
  ) {
    return generated;
  }

  const nativeSeries = (Array.isArray(options?.series) ? options.series[0] : options?.series) as
    | GaugeSeriesOption
    | undefined;

  if (nativeSeries && (nativeSeries.center !== undefined || nativeSeries.radius !== undefined)) {
    return generated;
  }

  const gauge = series[0];

  if (gauge?.type !== 'gauge') return generated;

  const startAngle = gauge.startAngle ?? GAUGE_METER_CONFIG.startAngle;
  const endAngle = gauge.endAngle ?? GAUGE_METER_CONFIG.endAngle;
  const sweep = startAngle - endAngle;
  const radiusOption = gauge.radius ?? GAUGE_METER_CONFIG.radius;

  if (
    (sweep !== 180 && sweep !== 270) ||
    startAngle + endAngle !== 180 ||
    typeof radiusOption !== 'string' ||
    !radiusOption.endsWith('%')
  ) {
    return generated;
  }

  const radiusRatio = Number.parseFloat(radiusOption) / 100;

  if (!Number.isFinite(radiusRatio) || radiusRatio <= 0 || radiusRatio > 1) {
    return generated;
  }

  const plotHeight = Math.max(120, height - GAUGE_METER_CONFIG.scoreSpace);
  const padding = GAUGE_METER_CONFIG.layoutPadding * 2;
  const bottomExtent = sweep === 270 ? Math.SQRT1_2 : 0;

  const radius =
    Math.min((width - padding) / 2, (plotHeight - padding) / (1 + bottomExtent)) * radiusRatio;

  if (radius <= 0) return generated;

  const center: [number, number] = [width / 2, plotHeight / 2 + ((1 - bottomExtent) * radius) / 2];

  const alignedGauge: GaugeSeriesOption = {
    ...gauge,
    radius,
    center,

    detail: {
      ...gauge.detail,
      offsetCenter: [0, plotHeight + GAUGE_METER_CONFIG.scoreValueOffset - center[1]],
    },

    title: {
      ...gauge.title,
      offsetCenter: [0, plotHeight + GAUGE_METER_CONFIG.scoreLabelOffset - center[1]],
    },
  };

  return {
    ...generated,
    series: [
      alignedGauge,
      ...series
        .slice(1)
        .map((item) =>
          item.type === 'gauge' && item.id === 'gauge-segment-labels'
            ? { ...item, radius, center }
            : item,
        ),
    ],
  };
};

export const useGaugeMeter = ({
  labels,
  data,
  value,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-gauge-meter-test-id',
}: GaugeMeterHookProps): GaugeMeterHookReturn => {
  const { theme } = useTheme();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<GaugeMeterResolvedColors>();
  const [chartWidth, setChartWidth] = useState(0);

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) {
      return;
    }

    setResolvedColors(resolveGaugeMeterColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  useLayoutEffect(() => {
    if (!rootElement) return;

    const styles = getComputedStyle(rootElement);

    const horizontalPadding =
      (Number.parseFloat(styles.paddingLeft) || 0) + (Number.parseFloat(styles.paddingRight) || 0);

    setChartWidth(Math.max(0, rootElement.clientWidth - horizontalPadding));

    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setChartWidth(entry.contentRect.width);
      }
    });

    observer.observe(rootElement);

    return () => observer.disconnect();
  }, [rootElement]);

  const definition = useMemo<GaugeMeterDefinition | undefined>(() => {
    if (!resolvedColors || !rootElement) {
      return undefined;
    }

    return createGaugeMeterDefinition(
      compactObject({
        labels,
        data,
        value,
        colors: resolvedColors,
        options,
        element: rootElement,
      }),
    );
  }, [labels, data, value, resolvedColors, options, rootElement]);

  const chartOptions = useMemo<GaugeMeterHookReturn['chartOptions']>(() => {
    if (!definition) {
      return undefined;
    }

    const generatedOptions = createEChartsOptions(definition);

    const alignedOptions = rootElement
      ? alignGaugeLayout(
          generatedOptions,
          options,
          chartWidth,
          resolveGaugeHeight(rootElement, options),
        )
      : generatedOptions;

    const mergedOptions = mergeGaugeMeterOptions(alignedOptions, options);

    if (mergedOptions.animation === false) {
      return mergedOptions;
    }

    const animatedOptions = applyEChartsSeriesAnimation(mergedOptions, options);

    return {
      ...mergedOptions,
      ...animatedOptions,

      ...(Array.isArray(animatedOptions.series)
        ? {
            series: animatedOptions.series.map((series) =>
              series.id === 'gauge-segment-labels' ? { ...series, animation: false } : series,
            ),
          }
        : {}),
    };
  }, [definition, options, rootElement, chartWidth, theme]);

  const wrapperProps = useMemo<GaugeMeterWrapperProps>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
      }),
    [className, effect, testId],
  );

  const isReady =
    rootElement !== null &&
    resolvedColors !== undefined &&
    definition !== undefined &&
    chartOptions !== undefined;

  return {
    wrapperRef,
    definition,
    chartOptions,
    wrapperProps,
    isReady,
  };
};
