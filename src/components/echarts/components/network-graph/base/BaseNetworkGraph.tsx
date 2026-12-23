/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import ECharts from '@/components/echarts/ECharts';

import { useNetworkGraph } from '../hooks/useNetworkGraph';

import { useStyles } from './BaseNetworkGraph.styles';
import type { BaseNetworkGraphProps } from './BaseNetworkGraph.types';

const BaseNetworkGraph = ({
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
  testId = 'echarts-network-graph-test-id',
}: BaseNetworkGraphProps) => {
  const {
    wrapperRef,
    chartOptions,
    definition,
    wrapperProps,
    crosshair,
    handlePointerMove,
    handlePointerLeave,
    isReady,
  } = useNetworkGraph(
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

  const styles = useStyles(options, crosshair, definition?.networkGraphColors.axisLine);
  const { container, ...rendererStyles } = rendererCustomStyles ?? {};
  const wrapperStyles = [styles.wrapper, customStyles?.wrapper, container];

  return (
    <div
      ref={wrapperRef}
      {...wrapperProps}
      css={wrapperStyles}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      {isReady && chartOptions ? (
        <ECharts
          key={`${chartId ?? 'network'}-${effect}`}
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
      {wrapperProps['data-crosshair'] === true && crosshair.visible ? (
        <>
          <div css={styles.horizontalCrosshair} />
          <div css={styles.verticalCrosshair} />
        </>
      ) : null}
    </div>
  );
};

export default BaseNetworkGraph;
