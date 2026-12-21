/** @jsxImportSource @emotion/react */

import { useMemo } from 'react';

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import ECharts from '@/components/echarts/ECharts';

import { useRadarChart } from '../hooks/useRadarChart';

import { useStyles } from './BaseRadarChart.styles';
import type { BaseRadarChartProps } from './BaseRadarChart.types';

const BaseRadarChart = ({
  data,
  colors,
  options,
  chartId,
  effect = 'none',
  showDownload = true,
  downloadPlacement = 'top-right',
  rendererCustomStyles,
  customStyles,
  className,
  testId = 'echarts-radar-chart-test-id',
}: BaseRadarChartProps) => {
  const styles = useStyles(options);

  const {
    wrapperRef,
    definition,
    chartOptions,
    wrapperProps,
    crosshairPosition,
    crosshairEnabled,
    handlePointerMove,
    handlePointerLeave,
    isReady,
  } = useRadarChart(
    compactObject({
      data,
      colors,
      options,
      effect,
      customStyles,
      rendererCustomStyles,
      className,
      testId,
    }),
  );

  const { container, ...rendererStyles } = rendererCustomStyles ?? {};
  const crosshairColor = colors?.axisLine
    ? definition?.radarChartColors.axisLine
    : definition?.radarChartColors.axisText;

  const crosshairStyles = useMemo(
    () =>
      crosshairColor
        ? styles.getCrosshairStyles({
            ...crosshairPosition,
            color: crosshairColor,
          })
        : undefined,
    [styles, crosshairColor, crosshairPosition],
  );

  return (
    <div
      ref={wrapperRef}
      {...wrapperProps}
      css={[styles.wrapper, customStyles?.wrapper, container]}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      {isReady && chartOptions ? (
        <ECharts
          key={`${chartId ?? 'radar'}-${effect}`}
          {...compactObject({
            chartId,
            options: chartOptions,
            showDownload,
            downloadPlacement,
            customStyles: {
              ...rendererStyles,
              chart: css([customStyles?.chart, rendererStyles.chart]),
            },
          })}
        />
      ) : null}

      {crosshairEnabled && crosshairPosition.visible && crosshairStyles ? (
        <>
          <div aria-hidden="true" css={crosshairStyles.horizontal} />
          <div aria-hidden="true" css={crosshairStyles.vertical} />
        </>
      ) : null}
    </div>
  );
};

export default BaseRadarChart;
