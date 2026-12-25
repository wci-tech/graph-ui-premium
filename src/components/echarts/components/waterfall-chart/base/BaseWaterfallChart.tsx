/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import ECharts from '@/components/echarts/ECharts';
import type { EChartsProps } from '@/components/echarts/ECharts.types';

import { useWaterfallChart } from '../hooks/useWaterfallChart';

import { useStyles } from './BaseWaterfallChart.styles';
import type { BaseWaterfallChartProps } from './BaseWaterfallChart.types';

/**
 * Renders the native waterfall chart once its wrapper colors are resolved.
 * Keeps container styles on the wrapper and forwards plot and download styles
 * to the native renderer.
 */
const BaseWaterfallChart = ({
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
  testId = 'echarts-waterfall-chart-test-id',
}: BaseWaterfallChartProps) => {
  const styles = useStyles(options);
  const { wrapperRef, chartOptions, wrapperProps, isReady } = useWaterfallChart(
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
  const wrapperStyles = [styles.wrapper, customStyles?.wrapper, container];

  if (!isReady || !chartOptions) {
    return <div ref={wrapperRef} {...wrapperProps} css={wrapperStyles} />;
  }

  const echartsProps: EChartsProps = compactObject({
    options: chartOptions,
    chartId,
    showDownload,
    downloadPlacement,
    customStyles: {
      ...rendererStyles,
      chart: css([customStyles?.chart, rendererStyles.chart]),
    },
  });

  return (
    <div ref={wrapperRef} {...wrapperProps} css={wrapperStyles}>
      <ECharts key={`${chartId ?? 'waterfall'}-${effect}`} {...echartsProps} />
    </div>
  );
};

export default BaseWaterfallChart;
