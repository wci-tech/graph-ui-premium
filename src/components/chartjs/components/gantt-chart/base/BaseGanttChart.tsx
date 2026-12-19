/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import Chartjs from '@/components/chartjs/Chartjs';
import type { ChartjsProps } from '@/components/chartjs/ChartJS.types';
import { CrosshairPlugin } from '@/components/chartjs/plugin/CrosshairPlugin';

import { useGanttChart } from '../hooks/useGanttChart';

import { useStyles } from './BaseGanttChart.styles';
import type { BaseGanttChartProps } from './BaseGanttChart.types';

const plugins: NonNullable<ChartjsProps['plugins']> = [CrosshairPlugin];

export const BaseGanttChart = ({
  data,
  colors,
  options,
  effect = 'none',
  showDownload = true,
  downloadPlacement = 'top-right',
  rendererCustomStyles,
  customStyles,
  className,
  testId = 'gantt-chart-test-id',
}: BaseGanttChartProps) => {
  const styles = useStyles(options);

  const { wrapperRef, processedData, ganttOptions, wrapperProps, isReady } = useGanttChart(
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

  if (!isReady) {
    return <div ref={wrapperRef} {...wrapperProps} css={wrapperStyles} />;
  }

  const chartjsProps: ChartjsProps = compactObject({
    type: 'bar' as const,
    data: processedData,
    options: ganttOptions,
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

export default BaseGanttChart;
