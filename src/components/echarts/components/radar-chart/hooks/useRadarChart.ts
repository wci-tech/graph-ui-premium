import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { compactObject, useTheme } from '@wci-tech/core-ui-premium';

import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';

import {
  createRadarChartDefinition,
  mergeRadarChartOptions,
  type RadarChartDefinition,
  resolveRadarChartColors,
} from '../base/BaseRadarChart.utils';
import type {
  CrosshairPosition,
  RadarChartHookProps,
  RadarChartHookReturn,
  RadarChartResolvedColors,
  RadarChartWrapperProps,
} from '../RadarChart.types';

const INITIAL_CROSSHAIR_POSITION: CrosshairPosition = {
  x: 0,
  y: 0,
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  visible: false,
};

export const useRadarChart = ({
  data,
  colors,
  options,
  effect = 'none',
  customStyles,
  rendererCustomStyles,
  className,
  testId = 'echarts-radar-chart-test-id',
}: RadarChartHookProps): RadarChartHookReturn => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [resolvedColors, setResolvedColors] = useState<RadarChartResolvedColors>();
  const [crosshairPosition, setCrosshairPosition] = useState<CrosshairPosition>(
    INITIAL_CROSSHAIR_POSITION,
  );

  const crosshairEnabled = options?.crosshair === true;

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

  const definition = useMemo<RadarChartDefinition | undefined>(() => {
    if (!rootElement || !resolvedColors) return undefined;

    return createRadarChartDefinition(
      compactObject({
        element: rootElement,
        data,
        colors: resolvedColors,
        options,
      }),
    );
  }, [rootElement, data, resolvedColors, options]);

  const chartOptions = useMemo<RadarChartHookReturn['chartOptions']>(() => {
    if (!definition) return undefined;

    const generatedOptions = createEChartsOptions(definition);
    const animatedOptions = applyEChartsSeriesAnimation(generatedOptions, options);

    return mergeRadarChartOptions(animatedOptions, options);
  }, [definition, options]);

  const wrapperProps = useMemo<RadarChartWrapperProps>(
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
    setCrosshairPosition((current) => (current.visible ? { ...current, visible: false } : current));
  }, []);

  const handlePointerMove = useCallback<React.PointerEventHandler<HTMLDivElement>>(
    (event) => {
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
      const scaleX = bounds.width / (wrapper.offsetWidth || bounds.width || 1);
      const scaleY = bounds.height / (wrapper.offsetHeight || bounds.height || 1);

      if (!scaleX || !scaleY || !surfaceBounds.width || !surfaceBounds.height) return;

      setCrosshairPosition({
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
    crosshairPosition,
    crosshairEnabled,
    handlePointerMove,
    handlePointerLeave,
    isReady,
  };
};
