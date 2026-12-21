import type { PointerEvent } from 'react';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import {
  createNetworkGraphDefinition,
  mergeNetworkGraphOptions,
  type NetworkGraphDefinition,
  resolveNetworkGraphColors,
} from '../base/BaseNetworkGraph.utils';
import type {
  NetworkGraphCrosshair,
  NetworkGraphHookProps,
  NetworkGraphHookReturn,
  NetworkGraphResolvedColors,
  NetworkGraphWrapperProps,
} from '../NetworkGraph.types';

const INITIAL_CROSSHAIR: NetworkGraphCrosshair = {
  x: 0,
  y: 0,
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  visible: false,
};

export const useNetworkGraph = ({
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-network-graph-test-id',
}: NetworkGraphHookProps): NetworkGraphHookReturn => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<NetworkGraphResolvedColors>();
  const [crosshair, setCrosshair] = useState<NetworkGraphCrosshair>(INITIAL_CROSSHAIR);
  const crosshairEnabled = options?.crosshair === true;

  useLayoutEffect(() => {
    setRootElement(wrapperRef.current);
  }, [customStyles?.wrapper, rendererCustomStyles?.container]);

  useLayoutEffect(() => {
    if (!rootElement) return;
    setResolvedColors(resolveNetworkGraphColors(rootElement, colors));
  }, [
    rootElement,
    colors,
    theme,
    className,
    customStyles?.wrapper,
    rendererCustomStyles?.container,
  ]);

  const definition = useMemo<NetworkGraphDefinition | undefined>(() => {
    if (!rootElement || !resolvedColors) return undefined;
    return createNetworkGraphDefinition(
      compactObject({
        element: rootElement,
        data,
        colors: resolvedColors,
        options,
      }),
    );
  }, [data, options, resolvedColors, rootElement]);

  const chartOptions = useMemo<NetworkGraphHookReturn['chartOptions']>(() => {
    if (!definition) return undefined;
    const generatedOptions = createEChartsOptions(definition);
    const animatedOptions = applyEChartsSeriesAnimation(generatedOptions, options);
    return mergeNetworkGraphOptions(animatedOptions, options);
  }, [definition, options]);

  const wrapperProps = useMemo<NetworkGraphWrapperProps>(
    () =>
      compactObject({
        className,
        'data-testid': testId,
        'data-effect': effect,
        'data-crosshair': crosshairEnabled,
      }),
    [className, crosshairEnabled, effect, testId],
  );

  const handlePointerLeave = useCallback(() => {
    setCrosshair((current) => (current.visible ? { ...current, visible: false } : current));
  }, []);

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!crosshairEnabled) return;

      const target = event.target;
      const surface = target instanceof Element ? target.closest('canvas, svg') : null;

      if (!surface || surface.closest('[data-testid="chart-download-popover"], button')) {
        handlePointerLeave();
        return;
      }

      const wrapper = event.currentTarget;
      const bounds = wrapper.getBoundingClientRect();
      const surfaceBounds = surface.getBoundingClientRect();

      // Convert viewport positions to wrapper-local CSS coordinates during effects.
      const scaleX = bounds.width / (wrapper.offsetWidth || bounds.width || 1);
      const scaleY = bounds.height / (wrapper.offsetHeight || bounds.height || 1);

      if (!scaleX || !scaleY) return;

      setCrosshair({
        x: (event.clientX - bounds.left) / scaleX - wrapper.clientLeft,
        y: (event.clientY - bounds.top) / scaleY - wrapper.clientTop,
        left: (surfaceBounds.left - bounds.left) / scaleX - wrapper.clientLeft,
        top: (surfaceBounds.top - bounds.top) / scaleY - wrapper.clientTop,
        width: surfaceBounds.width / scaleX,
        height: surfaceBounds.height / scaleY,
        visible: true,
      });
    },
    [crosshairEnabled, handlePointerLeave],
  );

  useLayoutEffect(() => {
    if (!crosshairEnabled) handlePointerLeave();
  }, [crosshairEnabled, handlePointerLeave]);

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
    crosshair,
    handlePointerMove,
    handlePointerLeave,
    isReady,
  };
};
