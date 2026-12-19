import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useAccessibleTextColor, useTheme } from '@wci-tech/core-ui-premium';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import {
  createHeatmapChartDefinition,
  type HeatmapChartDefinition,
  mergeHeatmapChartOptions,
  resolveHeatmapChartColors,
} from '../base/BaseHeatmapChart.utils';
import type {
  HeatmapChartHookProps,
  HeatmapChartHookReturn,
  HeatmapChartResolvedColors,
  HeatmapChartWrapperProps,
} from '../HeatmapChart.types';

export const useHeatmapChart = ({
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-heatmap-chart-test-id',
}: HeatmapChartHookProps): HeatmapChartHookReturn => {
  const { theme } = useTheme();
  const getAccessibleTextColor = useAccessibleTextColor();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<HeatmapChartResolvedColors>();

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) return;

    setResolvedColors(resolveHeatmapChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const definition = useMemo<HeatmapChartDefinition | undefined>(() => {
    if (!rootElement || !resolvedColors) return undefined;

    return createHeatmapChartDefinition(
      compactObject({
        element: rootElement,
        data,
        colors: resolvedColors,
        options,
        getAccessibleTextColor,
      }),
    );
  }, [data, options, resolvedColors, rootElement, getAccessibleTextColor]);

  const chartOptions = useMemo<HeatmapChartHookReturn['chartOptions']>(() => {
    if (!definition) return undefined;

    const generatedOptions = createEChartsOptions(definition);
    const animatedOptions = applyEChartsSeriesAnimation(generatedOptions, options);

    return mergeHeatmapChartOptions(animatedOptions, options);
  }, [definition, options]);

  const wrapperProps = useMemo<HeatmapChartWrapperProps>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
        'data-crosshair': options?.enableHover !== false && options?.crosshair === true,
      }),
    [className, effect, options?.crosshair, options?.enableHover, testId],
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
