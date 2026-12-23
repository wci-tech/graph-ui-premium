import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import { CrosshairPlugin } from '@/components/chartjs/plugin/CrosshairPlugin';
import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';
import { createPointHaloPlugin } from '@/components/chartjs/plugin/PointHaloPlugin';

import { STACKED_AREA_CHART_CONFIG } from '../base/BaseStackedAreaChart.constants';
import {
  createStackedAreaChartData,
  createStackedAreaChartOptions,
  resolveStackedAreaChartColors,
} from '../base/BaseStackedAreaChart.utils';
import type {
  StackedAreaChartHookProps,
  StackedAreaChartHookReturn,
  StackedAreaChartResolvedColors,
} from '../StackedAreaChart.types';

export const useStackedAreaChart = ({
  data,
  labels,
  colors,
  options,
  appearance = 'smooth',
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'stacked-area-chart-test-id',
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

  const processedData = useMemo<StackedAreaChartHookReturn['processedData']>(() => {
    if (!resolvedColors || !rootElement) {
      return {
        labels: Array.from(labels),
        datasets: [],
      };
    }

    return createStackedAreaChartData(
      compactObject({
        labels,
        data,
        colors: resolvedColors,
        rootElement,
        appearance,
        fillOpacity: options?.fillOpacity,
      }),
    );
  }, [appearance, data, labels, options?.fillOpacity, resolvedColors, rootElement]);

  const stackedAreaOptions = useMemo<StackedAreaChartHookReturn['stackedAreaOptions']>(() => {
    if (!resolvedColors || !rootElement) {
      return undefined;
    }

    return createStackedAreaChartOptions(
      compactObject({
        options,
        colors: resolvedColors,
        rootElement,
      }),
    );
  }, [options, resolvedColors, rootElement]);

  const plugins = useMemo<StackedAreaChartHookReturn['plugins']>(
    () => [
      CrosshairPlugin,
      LegendSpacingPlugin,
      createPointHaloPlugin({
        enabled: true,
        radiusOffset: STACKED_AREA_CHART_CONFIG.haloRadiusOffset,
        opacity: STACKED_AREA_CHART_CONFIG.haloOpacity,
      }),
    ],
    [],
  );

  const wrapperProps = useMemo<StackedAreaChartHookReturn['wrapperProps']>(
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
    rootElement !== null && resolvedColors !== undefined && stackedAreaOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    stackedAreaOptions,
    plugins,
    wrapperProps,
    isReady,
  };
};
