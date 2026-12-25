import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useAccessibleTextColor, useTheme } from '@wci-tech/core-ui-premium';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import {
  createSunburstChartDefinition,
  getResolvedSunburstChartColors,
  mergeSunburstChartOptions,
} from '../base/BaseSunburstChart.utils';
import type { SunburstChartProps, SunburstChartResolvedColors } from '../SunburstChart.types';

type SunburstChartHookProps = Pick<
  SunburstChartProps,
  'data' | 'series' | 'colors' | 'options' | 'customStyles' | 'rendererCustomStyles' | 'className'
>;

/**
 * Resolves inherited theme tokens at the mounted wrapper before preparing
 * native ECharts options.
 *
 * Theme and container overrides are re-read on change.
 *
 * Sunburst segment labels use the shared accessibility resolver to
 * maintain readable contrast against their individual background colors.
 */
export const useSunburstChart = ({
  data,
  series,
  colors,
  options,
  customStyles,
  rendererCustomStyles,
  className,
}: SunburstChartHookProps) => {
  const { theme } = useTheme();
  const getAccessibleTextColor = useAccessibleTextColor();

  const wrapperRef = useRef<HTMLDivElement>(null);

  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);

  const [resolvedColors, setResolvedColors] = useState<SunburstChartResolvedColors>();

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, []);

  useLayoutEffect(() => {
    if (!rootElement) return;

    setResolvedColors(getResolvedSunburstChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const definition = useMemo(() => {
    if (!rootElement || !resolvedColors) return undefined;

    return createSunburstChartDefinition({
      ...(data !== undefined ? { data } : {}),
      ...(series !== undefined ? { series } : {}),
      ...(options !== undefined ? { options } : {}),
      element: rootElement,
      colors: resolvedColors,
    });
  }, [data, series, options, resolvedColors, rootElement]);

  const chartOptions = useMemo(() => {
    if (!definition || !rootElement) return undefined;

    const generated = createEChartsOptions(definition);

    const merged = mergeSunburstChartOptions(
      generated,
      options,
      rootElement,
      getAccessibleTextColor,
    );

    if (merged.animation === false) return merged;

    return {
      ...merged,
      ...applyEChartsSeriesAnimation(merged, options),
    };
  }, [definition, options, rootElement, getAccessibleTextColor]);

  return {
    wrapperRef,
    chartOptions,
  };
};
