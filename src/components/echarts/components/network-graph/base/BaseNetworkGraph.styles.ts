import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { NetworkGraphCrosshair, NetworkGraphOptions } from '../NetworkGraph.types';

import { NETWORK_GRAPH_CONFIG } from './BaseNetworkGraph.constants';

const getWrapperStyles = (theme: ITheme, options?: NetworkGraphOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--network-graph-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

const getHorizontalCrosshairStyles = (crosshair: NetworkGraphCrosshair, color: string) => css`
  position: absolute;
  top: ${crosshair.y}px;
  left: ${crosshair.left}px;
  width: ${crosshair.width}px;
  z-index: 10;
  border-top: ${NETWORK_GRAPH_CONFIG.crosshairWidth}px dashed ${color};
  pointer-events: none;
`;

const getVerticalCrosshairStyles = (crosshair: NetworkGraphCrosshair, color: string) => css`
  position: absolute;
  top: ${crosshair.top}px;
  left: ${crosshair.x}px;
  height: ${crosshair.height}px;
  z-index: 10;
  border-left: ${NETWORK_GRAPH_CONFIG.crosshairWidth}px dashed ${color};
  pointer-events: none;
`;

export const useStyles = (
  options: NetworkGraphOptions | undefined,
  crosshair: NetworkGraphCrosshair,
  crosshairColor = 'var(--wci-chart-axis-line)',
) => {
  const { theme } = useTheme();
  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
      horizontalCrosshair: getHorizontalCrosshairStyles(crosshair, crosshairColor),
      verticalCrosshair: getVerticalCrosshairStyles(crosshair, crosshairColor),
    }),
    [theme, options, crosshair, crosshairColor],
  );
};
