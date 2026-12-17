import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

import {
  createCandlestickChartData,
  createCandlestickChartOptions,
  resolveCandlestickChartColors,
} from '../base/BaseCandlestickChart.utils';
import type {
  CandlestickChartHookProps,
  CandlestickChartHookReturn,
  CandlestickChartResolvedColors,
} from '../CandlestickChart.types';

export const useCandlestickChart = ({
  data,
  labels,
  colors,
  options,
  effect,
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'candlestick-chart-test-id',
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

  const processedData = useMemo<CandlestickChartHookReturn['processedData']>(() => {
    if (!resolvedColors) {
      return {
        datasets: [],
      };
    }

    return createCandlestickChartData({
      data,
      colors: resolvedColors,
    });
  }, [data, resolvedColors]);

  const candlestickOptions = useMemo<CandlestickChartHookReturn['candlestickOptions']>(() => {
    if (!resolvedColors) {
      return undefined;
    }

    return createCandlestickChartOptions(
      compactObject({
        data,
        labels,
        options,
        colors: resolvedColors,
      }),
    );
  }, [data, labels, options, resolvedColors]);

  const plugins = useMemo<CandlestickChartHookReturn['plugins']>(() => [LegendSpacingPlugin], []);

  const wrapperProps = useMemo<CandlestickChartHookReturn['wrapperProps']>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
      }),
    [className, effect, testId],
  );

  const isReady =
    rootElement !== null && resolvedColors !== undefined && candlestickOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    candlestickOptions,
    plugins,
    wrapperProps,
    isReady,
  };
};
