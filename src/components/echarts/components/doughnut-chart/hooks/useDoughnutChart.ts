import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import {
  createDoughnutChartDefinition,
  type DoughnutChartDefinition,
  mergeDoughnutChartOptions,
  resolveDoughnutChartColors,
} from '../base/BaseDoughnutChart.utils';
import type {
  DoughnutChartHookProps,
  DoughnutChartHookReturn,
  DoughnutChartResolvedColors,
  DoughnutChartWrapperProps,
} from '../DoughnutChart.types';

export const useDoughnutChart = ({
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-doughnut-chart-test-id',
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

  const definition = useMemo<DoughnutChartDefinition | undefined>(() => {
    if (!rootElement || !resolvedColors) {
      return undefined;
    }
    return createDoughnutChartDefinition(
      compactObject({
        element: rootElement,
        data,
        colors: resolvedColors,
        options,
      }),
    );
  }, [data, options, resolvedColors, rootElement]);
  const chartOptions = useMemo<DoughnutChartHookReturn['chartOptions']>(() => {
    if (!definition) {
      return undefined;
    }
    const generatedOptions = createEChartsOptions(definition);
    const animatedOptions = applyEChartsSeriesAnimation(generatedOptions, options);
    return mergeDoughnutChartOptions(animatedOptions, options);
  }, [definition, options]);
  const wrapperProps = useMemo<DoughnutChartWrapperProps>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
      }),
    [className, effect, testId],
  );
  const isReady =
    rootElement !== null &&
    resolvedColors !== undefined &&
    definition !== undefined &&
    chartOptions !== undefined;
  return {
    wrapperRef,
    definition,
    chartOptions,
    wrapperProps,
    isReady,
  };
};
