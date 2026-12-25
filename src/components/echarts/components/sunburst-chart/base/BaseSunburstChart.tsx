/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import ECharts from '@/components/echarts/ECharts';

import { useSunburstChart } from '../hooks/useSunburstChart';

import { useStyles } from './BaseSunburstChart.styles';
import type { BaseSunburstChartProps } from './BaseSunburstChart.types';

const DEFAULT_SUNBURST_CHART_ID = 'echarts-sunburst-chart';

/**
 * Renders the Chart 2 Sunburst once inherited colors have been resolved.
 *
 * The outer wrapper owns the container styles. Plot and download styles are
 * forwarded to the renderer without applying the container styles twice.
 */
const BaseSunburstChart = ({
  data,
  series,
  colors,
  options,
  chartId,
  effect = 'none',
  showDownload = true,
  downloadPlacement = 'top-right',
  rendererCustomStyles,
  customStyles,
  className,
  testId = 'echarts-sunburst-chart-test-id',
}: BaseSunburstChartProps) => {
  const styles = useStyles(options);
  const { wrapperRef, chartOptions } = useSunburstChart(
    compactObject({
      data,
      series,
      colors,
      options,
      customStyles,
      rendererCustomStyles,
      className,
    }),
  );

  const { container, ...rendererStyles } = rendererCustomStyles ?? {};
  const wrapperStyles = [styles.wrapper, customStyles?.wrapper, container];

  return (
    <div
      ref={wrapperRef}
      {...compactObject({ className, 'data-testid': testId, 'data-effect': effect })}
      css={wrapperStyles}
    >
      {chartOptions && (
        <ECharts
          key={`${chartId ?? DEFAULT_SUNBURST_CHART_ID}-${effect}`}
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
      )}
    </div>
  );
};

export default BaseSunburstChart;
