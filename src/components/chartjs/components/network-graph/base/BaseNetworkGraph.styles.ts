import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { NetworkGraphOptions } from '../NetworkGraph.types';

const getWrapperStyles = (theme: ITheme, options?: NetworkGraphOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--network-graph-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: NetworkGraphOptions) => {
  const { theme } = useTheme();
  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
    }),
    [theme, options],
  );
};
