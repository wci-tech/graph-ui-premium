/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import Chartjs from '@/components/chartjs/Chartjs';
import type { ChartjsProps } from '@/components/chartjs/ChartJS.types';

import { registerFunnelChart } from '../engine/registerFunnelChart';
import { useFunnelChart } from '../hooks/useFunnelChart';

import { useStyles } from './BaseFunnelChart.styles';
import type { BaseFunnelChartProps } from './BaseFunnelChart.types';

registerFunnelChart();

export const BaseFunnelChart = ({
  labels,
  data,
  label,
  color,
  colors,
  options,
  effect,
  showDownload = true,
  downloadPlacement = 'top-right',
  rendererCustomStyles,
  customStyles,
  className,
  testId = 'funnel-chart-test-id',
}: BaseFunnelChartProps) => {
  const styles = useStyles(options);

  const { wrapperRef, processedData, funnelOptions, plugins, wrapperProps, isReady } =
    useFunnelChart(
      compactObject({
        labels,
        data,
        label,
        color,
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

  if (!isReady || !funnelOptions) {
    return <div ref={wrapperRef} {...wrapperProps} css={wrapperStyles} />;
  }

  const chartjsProps: ChartjsProps = compactObject({
    type: 'funnel' as const,
    data: processedData,
    options: funnelOptions,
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

export default BaseFunnelChart;
