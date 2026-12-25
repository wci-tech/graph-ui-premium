import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useAccessibleTextColor, useTheme } from '@wci-tech/core-ui-premium';
import ChartDataLabels from 'chartjs-plugin-datalabels';

import { CrosshairPlugin } from '@/components/chartjs/plugin/CrosshairPlugin';
import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

import {
  createStackedBarChartData,
  createStackedBarChartOptions,
  resolveStackedBarChartColors,
} from '../base/BaseStackedBarChart.utils';
import type {
  StackedBarChartHookProps,
  StackedBarChartHookReturn,
  StackedBarChartResolvedColors,
} from '../StackedBarChart.types';

/**
 * Resolves theme tokens after mount and prepares native stacked-bar configuration.
 *
 * @param props - Native stacked-bar hook properties.
 * @returns Resolved chart configuration and wrapper state.
 */
export const useStackedBarChart = ({
  labels,
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'stacked-bar-chart-test-id',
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

  const processedData = useMemo<StackedBarChartHookReturn['processedData']>(() => {
    if (!rootElement || !resolvedColors) {
      return {
        labels: Array.from(labels),
        datasets: [],
      };
    }

    return createStackedBarChartData({
      labels,
      data,
      colors: resolvedColors,
      rootElement,
      horizontal: options?.horizontal ?? false,
      ...(options?.stackId !== undefined ? { stackId: options.stackId } : {}),
      ...(options?.barWidth !== undefined ? { barWidth: options.barWidth } : {}),
      ...(options?.maxBarWidth !== undefined ? { maxBarWidth: options.maxBarWidth } : {}),
    });
  }, [
    data,
    labels,
    options?.barWidth,
    options?.horizontal,
    options?.maxBarWidth,
    options?.stackId,
    resolvedColors,
    rootElement,
  ]);

  const stackedBarOptions = useMemo<StackedBarChartHookReturn['stackedBarOptions']>(() => {
    if (!resolvedColors || !rootElement) return undefined;

    return createStackedBarChartOptions(
      compactObject({
        options,
        colors: resolvedColors,
        rootElement,
        resolveLabelColor,
      }),
    );
  }, [options, resolvedColors, rootElement, resolveLabelColor]);

  const plugins = useMemo<StackedBarChartHookReturn['plugins']>(
    () => [CrosshairPlugin, LegendSpacingPlugin, ChartDataLabels],
    [],
  );

  const wrapperProps = useMemo<StackedBarChartHookReturn['wrapperProps']>(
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
    rootElement !== null && resolvedColors !== undefined && stackedBarOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    stackedBarOptions,
    plugins,
    wrapperProps,
    isReady,
  };
};
