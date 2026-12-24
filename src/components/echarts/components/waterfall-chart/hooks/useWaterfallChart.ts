import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import {
  createWaterfallChartDefinition,
  mergeWaterfallChartOptions,
  resolveWaterfallChartColors,
  type WaterfallChartDefinition,
} from '../base/BaseWaterfallChart.utils';
import type {
  WaterfallChartHookProps,
  WaterfallChartHookReturn,
  WaterfallChartResolvedColors,
  WaterfallChartWrapperProps,
} from '../WaterfallChart.types';

/** Re-resolves inherited theme tokens and prepares the native stacked waterfall. */
export const useWaterfallChart = ({
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-waterfall-chart-test-id',
}: WaterfallChartHookProps): WaterfallChartHookReturn => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<WaterfallChartResolvedColors>();

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) return;

    setResolvedColors(resolveWaterfallChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const definition = useMemo<WaterfallChartDefinition | undefined>(() => {
    if (!rootElement || !resolvedColors) return undefined;

    return createWaterfallChartDefinition({
      data,
      colors: resolvedColors,
      element: rootElement,
      ...(options ? { options } : {}),
    });
  }, [data, options, resolvedColors, rootElement]);

  const chartOptions = useMemo<WaterfallChartHookReturn['chartOptions']>(() => {
    if (!definition) return undefined;

    const generatedOptions = createEChartsOptions(definition);
    const mergedOptions = mergeWaterfallChartOptions(generatedOptions, options);

    if (mergedOptions.animation === false) return mergedOptions;

    const animatedOptions = applyEChartsSeriesAnimation(mergedOptions, options);
    const animatedSeries = animatedOptions.series;

    return {
      ...mergedOptions,
      ...animatedOptions,
      ...(Array.isArray(animatedSeries)
        ? {
            series: animatedSeries.map((item) =>
              item.id === 'waterfall-helper-series' ? { ...item, animation: false } : item,
            ),
          }
        : {}),
    };
  }, [definition, options]);

  const wrapperProps = useMemo<WaterfallChartWrapperProps>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
        'data-crosshair': options?.crosshair ?? false,
      }),
    [className, effect, options?.crosshair, testId],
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
