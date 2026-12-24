/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import Chartjs from '@/components/chartjs/Chartjs';
import type { ChartjsProps } from '@/components/chartjs/ChartJS.types';

import { useWaterfallChart } from '../hooks/useWaterfallChart';

import { useStyles } from './BaseWaterfallChart.styles';
import type { BaseWaterfallChartProps } from './BaseWaterfallChart.types';

/**
 * Renders the native waterfall chart once its wrapper colors are resolved.
 * Keeps container styles on the wrapper and forwards plot and download styles
 * to the native renderer.
 */
export const BaseWaterfallChart = ({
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
  testId = 'waterfall-chart-test-id',
}: BaseWaterfallChartProps) => {
  const styles = useStyles(options);
  const { wrapperRef, processedData, waterfallOptions, plugins, wrapperProps, isReady } =
    useWaterfallChart(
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
    options: waterfallOptions,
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

export default BaseWaterfallChart;
