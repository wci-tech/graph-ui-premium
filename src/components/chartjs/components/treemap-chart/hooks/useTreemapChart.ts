import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useAccessibleTextColor, useTheme } from '@wci-tech/core-ui-premium';

import {
  createTreemapChartData,
  createTreemapChartOptions,
  resolveTreemapChartColors,
} from '../base/BaseTreemapChart.utils';
import type {
  TreemapChartHookProps,
  TreemapChartHookReturn,
  TreemapChartResolvedColors,
} from '../TreemapChart.types';

export const useTreemapChart = ({
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'treemap-chart-test-id',
}: TreemapChartHookProps): TreemapChartHookReturn => {
  const { theme } = useTheme();
  const resolveLabelColor = useAccessibleTextColor();

  const wrapperRef = useRef<HTMLDivElement>(null);

  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);

  const [resolvedColors, setResolvedColors] = useState<TreemapChartResolvedColors>();

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) return;

    setResolvedColors(resolveTreemapChartColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const processedData = useMemo<TreemapChartHookReturn['processedData']>(() => {
    if (!rootElement || !resolvedColors) {
      return { datasets: [] };
    }

    return createTreemapChartData(
      compactObject({
        data,
        colors: resolvedColors,
        rootElement,
        options,
        resolveLabelColor,
      }),
    );
  }, [data, options, resolvedColors, rootElement, resolveLabelColor]);

  const treemapOptions = useMemo<TreemapChartHookReturn['treemapOptions']>(() => {
    if (!resolvedColors || !rootElement) return undefined;

    return createTreemapChartOptions(
      compactObject({
        data,
        options,
        colors: resolvedColors,
        rootElement,
      }),
    );
  }, [data, options, resolvedColors, rootElement]);

  const wrapperProps = useMemo<TreemapChartHookReturn['wrapperProps']>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
      }),
    [className, effect, testId],
  );

  const isReady =
    rootElement !== null && resolvedColors !== undefined && treemapOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    treemapOptions,
    wrapperProps,
    isReady,
  };
};
