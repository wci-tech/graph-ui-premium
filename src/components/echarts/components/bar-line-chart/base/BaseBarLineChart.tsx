/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import ECharts from '@/components/echarts/ECharts';

import { useBarLineChart } from '../hooks/useBarLineChart';

import { useStyles } from './BaseBarLineChart.styles';
import type { BaseBarLineChartProps } from './BaseBarLineChart.types';

const BaseBarLineChart = ({
  data,
  colors,
  options,
  chartId,
  appearance = 'smooth',
  effect = 'none',
  showTrendPoints = true,
  showDownload = true,
  downloadPlacement = 'top-right',
  rendererCustomStyles,
  customStyles,
  className,
  testId = 'echarts-bar-line-chart-test-id',
}: BaseBarLineChartProps) => {
  const styles = useStyles(options);

  const { wrapperRef, chartOptions, wrapperProps, isReady } = useBarLineChart(
    compactObject({
      data,
      colors,
      options,
      appearance,
      effect,
      showTrendPoints,
      customStyles,
      rendererCustomStyles,
      className,
      testId,
    }),
  );

  const { container, ...rendererStyles } = rendererCustomStyles ?? {};
  const wrapperStyles = [styles.wrapper, customStyles?.wrapper, container];

  return (
    <div ref={wrapperRef} {...wrapperProps} css={wrapperStyles}>
      {isReady && chartOptions ? (
        <ECharts
          key={`${chartId ?? 'bar-line'}-${effect}-${appearance}`}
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
    </div>
  );
};

export default BaseBarLineChart;
