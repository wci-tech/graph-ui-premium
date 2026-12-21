import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useAccessibleTextColor, useTheme } from '@wci-tech/core-ui-premium';
import ChartDataLabels from 'chartjs-plugin-datalabels';

import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

import {
  createPieChartData,
  createPieChartOptions,
  createPieCrosshairPlugin,
  resolvePieChartColors,
} from '../base/BasePieChart.utils';
import type {
  PieChartHookProps,
  PieChartHookReturn,
  PieChartResolvedColors,
} from '../PieChart.types';

export const usePieChart = ({
  label,
  labels,
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'pie-chart-test-id',
}: PieChartHookProps): PieChartHookReturn => {
  const { theme } = useTheme();
  const resolveLabelColor = useAccessibleTextColor();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<PieChartResolvedColors>();
  const events = (options as Record<string, unknown> | undefined)?.['events'];
  const crosshairEnabled =
    options?.crosshair === true && !(Array.isArray(events) && events.length === 0);

  /**
   * Capture the chart wrapper after mount so Canvas colors
   * can be resolved from computed CSS custom properties.
   */
  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  /**
   * Resolve chart CSS variables and consumer overrides
   * before passing color values to the Canvas API.
   */
  useLayoutEffect(() => {
    if (!rootElement) return;

    setResolvedColors(resolvePieChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  /**
   * Build the Chart.js Pie Chart data after all colors
   * have been resolved.
   */
  const processedData = useMemo<PieChartHookReturn['processedData']>(() => {
    if (!resolvedColors) {
      return {
        labels: Array.from(labels),
        datasets: [],
      };
    }

    return createPieChartData(
      compactObject({
        label,
        labels,
        data,
        colors: resolvedColors,
        options,
      }),
    );
  }, [label, data, labels, resolvedColors, options]);

  /**
   * Build the Chart.js options using resolved semantic colors.
   */
  const pieOptions = useMemo<PieChartHookReturn['pieOptions']>(() => {
    if (!rootElement || !resolvedColors) return undefined;

    return createPieChartOptions(
      compactObject({
        element: rootElement,
        options,
        colors: resolvedColors,
        resolveLabelColor: colors?.label === undefined ? resolveLabelColor : undefined,
      }),
    );
  }, [rootElement, options, resolvedColors, colors?.label, resolveLabelColor]);

  /**
   * Pie Chart-specific Chart.js plugins.
   */
  const plugins = useMemo<PieChartHookReturn['plugins']>(
    () => [LegendSpacingPlugin, createPieCrosshairPlugin(), ChartDataLabels],
    [],
  );

  /**
   * Wrapper attributes used by tests, styling and effects.
   */
  const wrapperProps = useMemo<PieChartHookReturn['wrapperProps']>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
        'data-crosshair': crosshairEnabled,
      }),
    [className, effect, testId, crosshairEnabled],
  );

  const isReady = rootElement !== null && resolvedColors !== undefined && pieOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    pieOptions,
    plugins,
    wrapperProps,
    isReady,
  };
};
