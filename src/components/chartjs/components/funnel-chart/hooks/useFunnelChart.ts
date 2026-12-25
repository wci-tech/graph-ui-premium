import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useAccessibleTextColor, useTheme } from '@wci-tech/core-ui-premium';
import ChartDataLabels from 'chartjs-plugin-datalabels';

import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

import {
  createFunnelChartCenterLabelPlugin,
  createFunnelChartData,
  createFunnelChartOptions,
  funnelCrosshairPlugin,
  resolveFunnelChartColors,
} from '../base/BaseFunnelChart.utils';
import type {
  FunnelChartHookProps,
  FunnelChartHookReturn,
  FunnelChartResolvedColors,
} from '../FunnelChart.types';

export const useFunnelChart = ({
  labels,
  data,
  label,
  color,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'funnel-chart-test-id',
}: FunnelChartHookProps): FunnelChartHookReturn => {
  const { theme } = useTheme();
  const resolveLabelColor = useAccessibleTextColor();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);

  const [resolvedColors, setResolvedColors] = useState<FunnelChartResolvedColors>();

  /**
   * Capture the chart wrapper after mount so Canvas colors
   * can be resolved from computed CSS custom properties.
   */
  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  /**
   * Resolve graph CSS variables and consumer overrides
   * before passing color values to the Canvas API.
   */
  useLayoutEffect(() => {
    if (!rootElement) {
      return;
    }

    setResolvedColors(resolveFunnelChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  /**
   * Build the Chart.js FunnelChart data after all colors
   * have been resolved.
   */
  const processedData = useMemo<FunnelChartHookReturn['processedData']>(() => {
    if (!rootElement || !resolvedColors) {
      return {
        labels: Array.from(labels),
        datasets: [],
      };
    }

    return createFunnelChartData(
      compactObject({
        labels,
        data,
        label,
        color,
        rootElement,
        colors: resolvedColors,
        options,
      }),
    );
  }, [labels, data, label, color, rootElement, resolvedColors, options]);

  /**
   * Build the Chart.js options using resolved semantic colors.
   */
  const funnelOptions = useMemo<FunnelChartHookReturn['funnelOptions']>(() => {
    if (!rootElement || !resolvedColors) {
      return undefined;
    }

    return createFunnelChartOptions(
      compactObject({
        options,
        colors: resolvedColors,
        rootElement,
        resolveLabelColor,
      }),
    );
  }, [options, resolvedColors, rootElement, resolveLabelColor]);

  /**
   * Build the center-label plugin used by vertical Funnel charts.
   */
  const centerLabelPlugin = useMemo(() => {
    if (!resolvedColors) {
      return undefined;
    }

    return createFunnelChartCenterLabelPlugin(
      compactObject({
        options,
        colors: resolvedColors,
        resolveLabelColor,
      }),
    );
  }, [options, resolvedColors, resolveLabelColor]);

  /**
   * FunnelChart-specific Chart.js plugins.
   */
  const plugins = useMemo<FunnelChartHookReturn['plugins']>(
    () =>
      [
        LegendSpacingPlugin,
        ChartDataLabels,
        funnelCrosshairPlugin,
        ...(centerLabelPlugin ? [centerLabelPlugin] : []),
      ] as unknown as FunnelChartHookReturn['plugins'],
    [centerLabelPlugin],
  );

  /**
   * Wrapper attributes used by tests, styling
   * and effect selectors.
   */
  const wrapperProps = useMemo<FunnelChartHookReturn['wrapperProps']>(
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
    rootElement !== null && resolvedColors !== undefined && funnelOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    funnelOptions,
    plugins,
    wrapperProps,
    isReady,
  };
};
