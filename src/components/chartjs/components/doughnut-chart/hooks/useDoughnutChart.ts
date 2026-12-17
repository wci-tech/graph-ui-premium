import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import {
  createDoughnutChartData,
  createDoughnutChartOptions,
  resolveDoughnutChartColors,
} from '../base/BaseDoughnutChart.utils';
import type {
  DoughnutChartHookProps,
  DoughnutChartHookReturn,
  DoughnutChartResolvedColors,
} from '../DoughnutChart.types';

export const useDoughnutChart = ({
  labels,
  data,
  series,
  colors,
  options,
  effect,
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'doughnut-chart-test-id',
}: DoughnutChartHookProps): DoughnutChartHookReturn => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);

  const [resolvedColors, setResolvedColors] = useState<DoughnutChartResolvedColors>();

  useLayoutEffect(() => {
    const element = wrapperRef.current;
    if (!element) return;
    setRootElement(element);
    setResolvedColors(resolveDoughnutChartColors(element, colors));
  }, [theme, colors, className, customStyles?.wrapper, rendererCustomStyles?.container]);

  const processedData = useMemo<DoughnutChartHookReturn['processedData']>(() => {
    if (!resolvedColors || !rootElement) {
      return {
        labels: Array.from(labels),
        datasets: [],
      };
    }

    return createDoughnutChartData(
      compactObject({ labels, data, series, element: rootElement, colors: resolvedColors }),
    );
  }, [data, labels, series, rootElement, resolvedColors]);

  const doughnutOptions = useMemo<DoughnutChartHookReturn['doughnutOptions']>(() => {
    if (!resolvedColors) {
      return undefined;
    }

    return createDoughnutChartOptions(
      compactObject({
        options,
        colors: resolvedColors,
      }),
    );
  }, [options, resolvedColors]);

  const wrapperProps = useMemo<DoughnutChartHookReturn['wrapperProps']>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
      }),
    [className, effect, testId],
  );

  const isReady =
    rootElement !== null && resolvedColors !== undefined && doughnutOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    doughnutOptions,
    wrapperProps,
    isReady,
  };
};
