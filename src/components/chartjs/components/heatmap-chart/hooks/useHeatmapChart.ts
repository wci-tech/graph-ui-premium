import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useAccessibleTextColor, useTheme } from '@wci-tech/core-ui-premium';
import ChartDataLabels from 'chartjs-plugin-datalabels';

import {
  createHeatmapChartData,
  createHeatmapChartOptions,
  heatmapCrosshairPlugin,
  resolveHeatmapChartColors,
} from '../base/BaseHeatmapChart.utils';
import type {
  HeatmapChartHookProps,
  HeatmapChartHookReturn,
  HeatmapChartResolvedColors,
} from '../HeatmapChart.types';

export const useHeatmapChart = ({
  data,
  label,
  xLabels,
  yLabels,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'heatmap-chart-test-id',
}: HeatmapChartHookProps): HeatmapChartHookReturn => {
  const { theme } = useTheme();
  const getAccessibleTextColor = useAccessibleTextColor();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);

  const [resolvedColors, setResolvedColors] = useState<HeatmapChartResolvedColors>();

  /**
   * Capture the wrapper after mount so Canvas colors
   * can be resolved from computed CSS custom properties.
   */
  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  /**
   * Resolve shared chart tokens and consumer overrides
   * before passing colors to the Canvas API.
   */
  useLayoutEffect(() => {
    if (!rootElement) {
      return;
    }

    setResolvedColors(resolveHeatmapChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  /**
   * Build the Chart.js matrix dataset after all colors
   * have been resolved.
   */
  const processedData = useMemo<HeatmapChartHookReturn['processedData']>(() => {
    if (!rootElement || !resolvedColors) {
      return {
        datasets: [],
      };
    }

    return createHeatmapChartData(
      compactObject({
        element: rootElement,
        data,
        label,
        xLabels,
        yLabels,
        colors: resolvedColors,
        options,
      }),
    );
  }, [rootElement, data, label, xLabels, yLabels, resolvedColors, options]);

  /**
   * Build Chart.js options using resolved semantic colors
   * and accessible cell label colors.
   */
  const heatmapOptions = useMemo<HeatmapChartHookReturn['heatmapOptions']>(() => {
    if (!rootElement || !resolvedColors) {
      return undefined;
    }

    return createHeatmapChartOptions(
      compactObject({
        element: rootElement,
        options,
        xLabels,
        yLabels,
        colors: resolvedColors,
        getAccessibleTextColor,
      }),
    );
  }, [rootElement, options, xLabels, yLabels, resolvedColors, getAccessibleTextColor]);

  /**
   * Heatmap-specific Chart.js plugins.
   */
  const plugins = useMemo<HeatmapChartHookReturn['plugins']>(
    () => [heatmapCrosshairPlugin, ChartDataLabels],
    [],
  );

  /**
   * Wrapper attributes used by tests, styling and effects.
   */
  const wrapperProps = useMemo<HeatmapChartHookReturn['wrapperProps']>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
        'data-crosshair': options?.enableHover !== false && options?.crosshair === true,
      }),
    [className, testId, effect, options?.crosshair, options?.enableHover],
  );

  const isReady =
    rootElement !== null && resolvedColors !== undefined && heatmapOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    heatmapOptions,
    plugins,
    wrapperProps,
    isReady,
  };
};
