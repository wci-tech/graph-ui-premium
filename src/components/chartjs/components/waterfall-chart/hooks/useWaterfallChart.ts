import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';
import ChartDataLabels from 'chartjs-plugin-datalabels';

import { CrosshairPlugin } from '@/components/chartjs/plugin/CrosshairPlugin';
import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

import {
  createWaterfallChartData,
  createWaterfallChartOptions,
  resolveWaterfallChartColors,
} from '../base/BaseWaterfallChart.utils';
import type {
  WaterfallChartHookProps,
  WaterfallChartHookReturn,
  WaterfallChartResolvedColors,
} from '../WaterfallChart.types';

/** Re-resolves inherited theme tokens and prepares the native floating-bar chart. */
export const useWaterfallChart = ({
  labels,
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'waterfall-chart-test-id',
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

  const processedData = useMemo<WaterfallChartHookReturn['processedData']>(() => {
    if (!resolvedColors) {
      return {
        labels: Array.from(labels),
        datasets: [],
      };
    }

    return createWaterfallChartData(
      compactObject({
        labels,
        data,
        colors: resolvedColors,
        options,
      }),
    );
  }, [data, labels, options, resolvedColors]);

  const waterfallOptions = useMemo<WaterfallChartHookReturn['waterfallOptions']>(() => {
    if (!resolvedColors || !rootElement) return undefined;

    return createWaterfallChartOptions(
      compactObject({
        options,
        colors: resolvedColors,
        data,
        rootElement,
      }),
    );
  }, [data, options, resolvedColors, rootElement]);

  const plugins = useMemo<WaterfallChartHookReturn['plugins']>(
    () => [CrosshairPlugin, LegendSpacingPlugin, ChartDataLabels],
    [],
  );

  const wrapperProps = useMemo<WaterfallChartHookReturn['wrapperProps']>(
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
    rootElement !== null && resolvedColors !== undefined && waterfallOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    waterfallOptions,
    plugins,
    wrapperProps,
    isReady,
  };
};
