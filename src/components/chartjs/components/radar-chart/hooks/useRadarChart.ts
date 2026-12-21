import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';
import { createPointHaloPlugin } from '@/components/chartjs/plugin/PointHaloPlugin';

import { RADAR_CHART_CONFIG } from '../base/BaseRadarChart.constants';
import {
  createRadarChartData,
  createRadarChartOptions,
  createRadarCrosshairPlugin,
  resolveRadarChartColors,
} from '../base/BaseRadarChart.utils';
import type {
  RadarChartHookProps,
  RadarChartHookReturn,
  RadarChartResolvedColors,
} from '../RadarChart.types';

export const useRadarChart = ({
  data,
  labels,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'radar-chart-test-id',
}: RadarChartHookProps): RadarChartHookReturn => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<RadarChartResolvedColors>();

  const events = (options as Record<string, unknown> | undefined)?.['events'];
  const crosshairEnabled =
    options?.crosshair === true && !(Array.isArray(events) && events.length === 0);

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) return;

    setResolvedColors(resolveRadarChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const processedData = useMemo<RadarChartHookReturn['processedData']>(() => {
    if (!resolvedColors || !rootElement) {
      return {
        labels: Array.from(labels),
        datasets: [],
      };
    }

    return createRadarChartData(
      compactObject({
        labels,
        data,
        colors: resolvedColors,
        rootElement,
        options,
      }),
    );
  }, [data, labels, resolvedColors, rootElement, options]);

  const radarOptions = useMemo<RadarChartHookReturn['radarOptions']>(() => {
    if (!resolvedColors || !rootElement) return undefined;

    return createRadarChartOptions(
      compactObject({
        options,
        colors: resolvedColors,
        data,
        rootElement,
        crosshairColor: colors?.axisLine ? resolvedColors.axisLine : resolvedColors.axisText,
      }),
    );
  }, [options, data, resolvedColors, rootElement, colors?.axisLine]);

  const plugins = useMemo<RadarChartHookReturn['plugins']>(
    () => [
      LegendSpacingPlugin,
      createRadarCrosshairPlugin(),
      createPointHaloPlugin({
        enabled: true,
        radiusOffset: RADAR_CHART_CONFIG.haloRadiusOffset,
        opacity: RADAR_CHART_CONFIG.haloOpacity,
      }),
    ],
    [],
  );

  const wrapperProps = useMemo<RadarChartHookReturn['wrapperProps']>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
        'data-crosshair': crosshairEnabled,
      }),
    [className, effect, testId, crosshairEnabled],
  );

  const isReady =
    rootElement !== null && resolvedColors !== undefined && radarOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    radarOptions,
    plugins,
    wrapperProps,
    isReady,
  };
};
