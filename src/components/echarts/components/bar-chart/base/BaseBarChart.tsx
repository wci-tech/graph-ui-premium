/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import ECharts from '@/components/echarts/ECharts';

import { useBarChart } from '../hooks/useBarChart';

import { useStyles } from './BaseBarChart.styles';
import type { BaseBarChartProps } from './BaseBarChart.types';

const BaseBarChart = ({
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
  testId = 'echarts-bar-chart-test-id',
}: BaseBarChartProps) => {
  const styles = useStyles(options);

  const { wrapperRef, chartOptions, wrapperProps, isReady } = useBarChart(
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

  const horizontal = options?.horizontal ?? false;

  const wrapperStyles = [styles.wrapper, customStyles?.wrapper];

  return (
    <div ref={wrapperRef} {...wrapperProps} css={wrapperStyles}>
      {isReady && chartOptions ? (
        <ECharts
          key={`${chartId ?? 'bar'}-${effect}-${horizontal}`}
          {...compactObject({
            chartId,
            options: chartOptions,
            showDownload,
            downloadPlacement,
            customStyles: {
              ...rendererCustomStyles,
              chart: css([customStyles?.chart, rendererCustomStyles?.chart]),
            },
          })}
        />
      ) : null}
    </div>
  );
};

export default BaseBarChart;
