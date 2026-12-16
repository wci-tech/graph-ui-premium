/** @jsxImportSource @emotion/react */
import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { DownloadPlacement } from '@/engines/engine.types';

const getHeight = (height?: number | string): string => {
  if (typeof height === 'number') {
    return `${height}px`;
  }

  return height ?? 'var(--chart-height, 400px)';
};

const getContainerStyles = () => css`
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
`;

const getWrapperStyles = (height?: number | string) => {
  const resolvedHeight = getHeight(height);

  return css`
    position: relative;
    display: block;
    width: 100%;
    height: ${resolvedHeight};
    overflow: hidden;
  `;
};

const getCanvasWrapperStyles = () => css`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  line-height: 0;
`;

const getCanvasStyles = () => css`
  display: block;
  width: 100% !important;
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

const getLabelWrapperStyles = (theme: ITheme) => css`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.get(8)};
`;

export const useStyles = () => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      container: getContainerStyles(),
      wrapper: (height?: number | string) => getWrapperStyles(height),
      canvasWrapper: getCanvasWrapperStyles(),
      canvas: getCanvasStyles(),
      downloadWrapper: (placement: DownloadPlacement) => getDownloadWrapperStyles(theme, placement),
      downloadTrigger: getDownloadTriggerStyles(),
      downloadMenu: getDownloadMenuStyles(theme),
      downloadMenuLabel: getDownloadMenuLabelStyles(),
      downloadText: getDownloadTextStyles(),
      labelWrapper: getLabelWrapperStyles(theme),
    }),
    [theme],
  );
};
