import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import type { StackedAreaChartDefinition } from '@/components/echarts/components/stacked-area-chart/base/BaseStackedAreaChart.utils';
import {
  createStackedAreaChartDefinition,
  mergeStackedAreaChartOptions,
  resolveStackedAreaChartColors,
} from '@/components/echarts/components/stacked-area-chart/base/BaseStackedAreaChart.utils';
import type {
  StackedAreaChartHookProps,
  StackedAreaChartHookReturn,
  StackedAreaChartResolvedColors,
  StackedAreaChartWrapperProps,
} from '@/components/echarts/components/stacked-area-chart/StackedAreaChart.types';
import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

export const useStackedAreaChart = ({
  data,
  colors,
  options,
  appearance = 'smooth',
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-stacked-area-chart-test-id',
}: StackedAreaChartHookProps): StackedAreaChartHookReturn => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<StackedAreaChartResolvedColors>();

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) {
      return;
    }

    setResolvedColors(resolveStackedAreaChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const definition = useMemo<StackedAreaChartDefinition | undefined>(() => {
    if (!rootElement || !resolvedColors) {
      return undefined;
    }

    return createStackedAreaChartDefinition({
      element: rootElement,
      data,
      colors: resolvedColors,
      appearance,
      ...(options !== undefined ? { options } : {}),
    });
  }, [appearance, data, options, resolvedColors, rootElement]);

  const chartOptions = useMemo<StackedAreaChartHookReturn['chartOptions']>(() => {
    if (!definition) {
      return undefined;
    }

    const generatedOptions = createEChartsOptions(definition);
    const mergedOptions = mergeStackedAreaChartOptions(generatedOptions, options);

    if (mergedOptions.animation === false) return mergedOptions;

    const animatedOptions = applyEChartsSeriesAnimation(mergedOptions, options);

    return { ...mergedOptions, ...animatedOptions };
  }, [definition, options]);

  const wrapperProps = useMemo<StackedAreaChartWrapperProps>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-appearance': appearance,
        'data-effect': effect,
        'data-crosshair': options?.crosshair ?? false,
      }),
    [appearance, className, effect, options?.crosshair, testId],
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
