import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';
import type { Plugin } from 'chart.js';

import {
  createGaugeMeterData,
  createGaugeMeterOptions,
  createGaugeMeterPlugins,
  resolveGaugeMeterColors,
  resolveGaugeMeterValue,
} from '../base/BaseGaugeMeter.utils';
import type {
  GaugeMeterHookProps,
  GaugeMeterHookReturn,
  GaugeMeterResolvedColors,
} from '../GaugeMeter.types';

export const useGaugeMeter = ({
  labels,
  data,
  value,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'gauge-meter-test-id',
}: GaugeMeterHookProps): GaugeMeterHookReturn => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<GaugeMeterResolvedColors>();

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) {
      return;
    }

    setResolvedColors(resolveGaugeMeterColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const resolvedValue = useMemo(
    () => resolveGaugeMeterValue(data, value ?? options?.value, options?.max, options?.min),
    [data, value, options?.value, options?.max, options?.min],
  );

  const processedData = useMemo(() => {
    if (!resolvedColors) {
      return {
        labels: Array.from(labels),
        datasets: [],
      };
    }

    return createGaugeMeterData({
      labels,
      data,
      colors: resolvedColors,
    });
  }, [data, labels, resolvedColors]);

  const gaugeOptions = useMemo(() => {
    if (!resolvedColors) {
      return undefined;
    }

    return createGaugeMeterOptions(
      compactObject({
        options,
        colors: resolvedColors,
        value: resolvedValue,
        label: options?.label ?? labels[0] ?? 'Score',
      }),
    );
  }, [options, resolvedColors, resolvedValue, labels]);

  const pluginConfig = useMemo(
    () =>
      resolvedColors
        ? compactObject({ data, value: resolvedValue, colors: resolvedColors, options })
        : undefined,
    [data, options, resolvedColors, resolvedValue],
  );
  const pluginConfigRef = useRef(pluginConfig);
  useLayoutEffect(() => {
    pluginConfigRef.current = pluginConfig;
  }, [pluginConfig]);
  const plugins = useMemo<Plugin<'doughnut'>[]>(
    () => createGaugeMeterPlugins(() => pluginConfigRef.current),
    [],
  );

  const wrapperProps = useMemo(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
      }),
    [className, effect, testId],
  );

  const isReady =
    rootElement !== null && resolvedColors !== undefined && gaugeOptions !== undefined;

  return {
    wrapperRef,
    processedData,
    gaugeOptions,
    plugins,
    wrapperProps,
    resolvedColors,
    resolvedValue,
    isReady,
  };
};
