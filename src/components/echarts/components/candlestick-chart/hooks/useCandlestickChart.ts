import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import {
  type CandlestickChartDefinition,
  createCandlestickChartDefinition,
  mergeCandlestickChartOptions,
  resolveCandlestickChartColors,
} from '../base/BaseCandlestickChart.utils';
import type {
  CandlestickChartHookProps,
  CandlestickChartHookReturn,
  CandlestickChartResolvedColors,
  CandlestickChartWrapperProps,
} from '../CandlestickChart.types';

export const useCandlestickChart = ({
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-candlestick-chart-test-id',
}: CandlestickChartHookProps): CandlestickChartHookReturn => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<CandlestickChartResolvedColors>();

  useLayoutEffect(() => {
    const element = wrapperRef.current;

    if (!element) {
      return;
    }

    setRootElement(element);
    setResolvedColors(resolveCandlestickChartColors(element, colors));
  }, [theme, colors, className, customStyles?.wrapper, rendererCustomStyles?.container]);

  const definition = useMemo<CandlestickChartDefinition | undefined>(() => {
    if (!resolvedColors) {
      return undefined;
    }

    return createCandlestickChartDefinition(
      compactObject({ data, colors: resolvedColors, timeUnit: options?.timeUnit }),
    );
  }, [data, resolvedColors, options?.timeUnit]);

  const chartOptions = useMemo<CandlestickChartHookReturn['chartOptions']>(() => {
    if (!definition) {
      return undefined;
    }

    const generatedOptions = createEChartsOptions(definition);

    const animatedOptions = applyEChartsSeriesAnimation(generatedOptions, options);

    return mergeCandlestickChartOptions(animatedOptions, options);
  }, [definition, options]);

  const wrapperProps = useMemo<CandlestickChartWrapperProps>(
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
