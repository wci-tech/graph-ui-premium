/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import { compactObject, Icon, PopOver, Typography } from '@wci-tech/core-ui-premium';

import { useECharts } from './hooks/useECharts';
import { DOWNLOAD_ITEMS } from './utils/ECharts.constants';
import { useStyles } from './ECharts.styles';
import type { DownloadFormat, EChartsProps } from './ECharts.types';

export const ECharts = ({
  options,
  chartId,
  ariaLable,
  downloadText,
  showDownload = true,
  downloadPlacement = 'top-right',
  customStyles = {},
}: EChartsProps) => {
  const styles = useStyles();

  const { chartRef, handleDownload } = useECharts(
    compactObject({
      options,
      chartId,
    }),
  );

  const popOverPlacement = downloadPlacement.startsWith('bottom')
    ? downloadPlacement.endsWith('right')
      ? 'top-end'
      : 'top-start'
    : downloadPlacement.endsWith('right')
      ? 'bottom-end'
      : 'bottom-start';

  return (
    <div css={[styles.root, customStyles.container]}>
      {showDownload ? (
        <div css={[styles.downloadWrapper(downloadPlacement), customStyles.downloadWrapper]}>
          <PopOver
            testId="chart-download-popover"
            items={DOWNLOAD_ITEMS}
            trigger="click"
            placement={popOverPlacement}
            effect="slide"
            renderWithPortal={false}
            onSelect={(id) => handleDownload(id as DownloadFormat)}
            customStyles={{
              trigger: css([styles.downloadTrigger, customStyles.downloadTrigger]),
              dropdown: css([styles.downloadMenu, customStyles.downloadMenu]),
              popOverDropdownCustomStyles: {
                listLabel: styles.downloadMenuLabel,
              },
            }}
          >
            <div
              tabIndex={0}
              role="button"
              aria-label={ariaLable || 'Download chart'}
              css={[styles.labelWrapper, customStyles.downloadLabel]}
            >
              <Typography variant="span" customStyles={styles.downloadText}>
                {downloadText || 'Download'}
              </Typography>
              <Icon
                name="arrowDown"
                color="currentColor"
                customStyles={css([customStyles.downloadIcon])}
              />
            </div>
          </PopOver>
        </div>
      ) : null}

      <div css={[styles.chartWrapper(options?.height), customStyles.chartWrapper]}>
        <div ref={chartRef} css={[styles.chart, customStyles.chart]} />
      </div>
    </div>
  );
};

export default ECharts;
