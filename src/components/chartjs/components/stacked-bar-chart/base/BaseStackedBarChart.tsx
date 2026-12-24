/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import Chartjs from '@/components/chartjs/Chartjs';
import type { ChartjsProps } from '@/components/chartjs/ChartJS.types';

import { useStackedBarChart } from '../hooks/useStackedBarChart';

import { useStyles } from './BaseStackedBarChart.styles';
import type { BaseStackedBarChartProps } from './BaseStackedBarChart.types';

/**
 * Renders the native stacked-bar chart once its wrapper colors are resolved.
 * Keeps container styles on the wrapper and forwards plot and download styles
 * to the native renderer.
 */
export const BaseStackedBarChart = ({
  labels,
  data,
  colors,
  options,
  effect,
  showDownload = true,
  downloadPlacement = 'top-right',
  rendererCustomStyles,
  customStyles,
  className,
  testId = 'stacked-bar-chart-test-id',
}: BaseStackedBarChartProps) => {
  const styles = useStyles(options);
  const { wrapperRef, processedData, stackedBarOptions, plugins, wrapperProps, isReady } =
    useStackedBarChart(
      compactObject({
        labels,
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

  if (!isReady) {
    return <div ref={wrapperRef} {...wrapperProps} css={wrapperStyles} />;
  }

  const chartjsProps: ChartjsProps = compactObject({
    type: 'bar' as const,
    data: processedData,
    options: stackedBarOptions,
    plugins,
    showDownload,
    downloadPlacement,
    customStyles: {
      ...rendererStyles,
      chart: css([customStyles?.chart, rendererStyles.chart]),
    },
  });

  return (
    <div ref={wrapperRef} {...wrapperProps} css={wrapperStyles}>
      <Chartjs {...chartjsProps} />
    </div>
  );
};

export default BaseStackedBarChart;
