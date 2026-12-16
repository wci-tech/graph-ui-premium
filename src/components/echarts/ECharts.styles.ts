/** @jsxImportSource @emotion/react */
import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { DownloadPlacement } from '@/engines/engine.types';

import { DEFAULT_ECHARTS_HEIGHT } from './utils/ECharts.constants';

const getHeight = (height?: number | string): string => {
  if (typeof height === 'number') {
    return `${height}px`;
  }

  if (typeof height === 'string' && height.trim().length > 0) {
    return height;
  }

  return `var(--chart-height, ${DEFAULT_ECHARTS_HEIGHT}px)`;
};

const getRootStyles = () => css`
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
`;

const getChartWrapperStyles = (height?: number | string) => css`
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  height: ${getHeight(height)};
  overflow: hidden;
`;

const getChartStyles = () => css`
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  height: 100% !important;
`;

const getDownloadWrapperStyles = (theme: ITheme, placement: DownloadPlacement) => css`
  position: relative;
  z-index: ${theme.zIndex.core.above};
  display: flex;
  flex-shrink: 0;
  justify-content: ${placement.endsWith('left') ? 'flex-start' : 'flex-end'};
  order: ${placement.startsWith('bottom') ? 1 : -1};
  padding: ${theme.spacing.get(8)} ${theme.spacing.get(12)};
`;

const getDownloadTriggerStyles = () => css`
  cursor: pointer;
`;

const getLabelWrapperStyles = (theme: ITheme) => css`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.get(8)};
`;

const getDownloadMenuStyles = (theme: ITheme) => css`
  background-color: ${theme.colors.commonColors.white};
  border: ${theme.border.width.thin} solid var(--wci-gray-400);
  color: ${theme.colors.commonColors.black};
`;

const getDownloadMenuLabelStyles = () => css`
  && {
    color: inherit;
  }
`;

const getDownloadTextStyles = () => css`
  && {
    color: inherit;
  }
`;

export const useStyles = () => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      root: getRootStyles(),
      chartWrapper: (height?: number | string) => getChartWrapperStyles(height),
      chart: getChartStyles(),
      downloadWrapper: (placement: DownloadPlacement) => getDownloadWrapperStyles(theme, placement),
      downloadTrigger: getDownloadTriggerStyles(),
      labelWrapper: getLabelWrapperStyles(theme),
      downloadMenu: getDownloadMenuStyles(theme),
      downloadMenuLabel: getDownloadMenuLabelStyles(),
      downloadText: getDownloadTextStyles(),
    }),
    [theme],
  );
};
