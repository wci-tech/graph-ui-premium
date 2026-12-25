import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useAccessibleTextColor, useTheme } from '@wci-tech/core-ui-premium';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import {
  createStackedBarChartDefinition,
  mergeStackedBarChartOptions,
  resolveStackedBarChartColors,
  type StackedBarChartDefinition,
} from '../base/BaseStackedBarChart.utils';
import type {
  StackedBarChartHookProps,
  StackedBarChartHookReturn,
  StackedBarChartResolvedColors,
  StackedBarChartWrapperProps,
} from '../StackedBarChart.types';

/**
 * Resolves theme tokens after mount and prepares native stacked-bar configuration.
 *
 * @param props - Native stacked-bar hook properties.
 * @returns Resolved chart configuration and wrapper state.
 */
export const useStackedBarChart = ({
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-stacked-bar-chart-test-id',
}: StackedBarChartHookProps): StackedBarChartHookReturn => {
  const { theme } = useTheme();
  const resolveLabelColor = useAccessibleTextColor();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<StackedBarChartResolvedColors>();

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) return;

    setResolvedColors(resolveStackedBarChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const definition = useMemo<StackedBarChartDefinition | undefined>(() => {
    if (!rootElement || !resolvedColors) {
      return undefined;
    }

    return createStackedBarChartDefinition({
      element: rootElement,
      data,
      colors: resolvedColors,
      resolveLabelColor,
      ...(options !== undefined ? { options } : {}),
    });
  }, [data, options, resolvedColors, rootElement, resolveLabelColor]);

  const chartOptions = useMemo<StackedBarChartHookReturn['chartOptions']>(() => {
    if (!definition) {
      return undefined;
    }

    const generatedOptions = createEChartsOptions(definition);

    const mergedOptions = mergeStackedBarChartOptions(generatedOptions, options);

    if (mergedOptions.animation === false) return mergedOptions;

    const animatedOptions = applyEChartsSeriesAnimation(mergedOptions, options);

    return { ...mergedOptions, ...animatedOptions };
  }, [definition, options]);

  const wrapperProps = useMemo<StackedBarChartWrapperProps>(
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
