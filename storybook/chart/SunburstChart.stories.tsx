/** @jsxImportSource @emotion/react */
import type { ReactNode } from 'react';

import { css } from '@emotion/react';

import type { Meta } from '@storybook/react';
import { Box, Typography } from '@wci-tech/core-ui-premium';

import { Chart } from '@/charts/Chart';
import type { ChartColors, ChartData, DownloadPlacement } from '@/engines/engine.types';
import type { SunburstChartData } from '@/components/echarts/components/sunburst-chart/SunburstChart.types';

/* -------------------------------------------------------------------------- */
/* Meta                                                                        */
/* -------------------------------------------------------------------------- */

const meta: Meta<typeof Chart> = {
  title: 'components/Charts/SunburstChart',
  component: Chart,
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

type SharedSunburstEffect =
  | 'none'
  | 'bounce'
  | 'wobble'
  | 'elastic'
  | 'progressive-trace'
  | 'elastic-glide'
  | 'staggered-reveal';

/* -------------------------------------------------------------------------- */
/* Effects                                                                     */
/* -------------------------------------------------------------------------- */

const SUNBURST_EFFECTS: readonly SharedSunburstEffect[] = [
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
  'none',
];

/* -------------------------------------------------------------------------- */
/* Data                                                                        */
/* -------------------------------------------------------------------------- */

const commonSunburstData = {
  labels: [],
  series: [
    {
      label: 'Global Distribution',
      data: [
        {
          name: 'North America',
          children: [
            {
              name: 'USA',
              value: 40,
              children: [
                {
                  name: 'Technology',
                  value: 25,
                },
                {
                  name: 'Retail',
                  value: 15,
                },
              ],
            },
            {
              name: 'Canada',
              value: 20,
              children: [
                {
                  name: 'Technology',
                  value: 12,
                },
                {
                  name: 'Finance',
                  value: 8,
                },
              ],
            },
          ],
        },
        {
          name: 'Europe',
          children: [
            {
              name: 'Germany',
              value: 30,
              children: [
                {
                  name: 'Automotive',
                  value: 18,
                },
                {
                  name: 'Technology',
                  value: 12,
                },
              ],
            },
            {
              name: 'France',
              value: 10,
            },
            {
              name: 'United Kingdom',
              value: 18,
            },
          ],
        },
        {
          name: 'Asia',
          children: [
            {
              name: 'India',
              value: 35,
              children: [
                {
                  name: 'Technology',
                  value: 22,
                },
                {
                  name: 'Services',
                  value: 13,
                },
              ],
            },
            {
              name: 'Japan',
              value: 25,
            },
            {
              name: 'China',
              value: 32,
            },
          ],
        },
        {
          name: 'Oceania',
          children: [
            {
              name: 'Australia',
              value: 18,
            },
            {
              name: 'New Zealand',
              value: 7,
            },
          ],
        },
        {
          name: 'South America',
          children: [
            {
              name: 'Brazil',
              value: 22,
            },
            {
              name: 'Argentina',
              value: 9,
            },
          ],
        },
      ],
    },
  ],
} satisfies SunburstChartData & Pick<ChartData, 'labels'>;

const flatSunburstData = {
  labels: [],
  series: [
    {
      label: 'Revenue Channels',
      data: [
        {
          name: 'Subscriptions',
          value: 48,
        },
        {
          name: 'Enterprise',
          value: 31,
        },
        {
          name: 'Marketplace',
          value: 17,
        },
        {
          name: 'Services',
          value: 12,
        },
        {
          name: 'Other',
          value: 5,
        },
      ],
    },
  ],
} satisfies SunburstChartData & Pick<ChartData, 'labels'>;

const customPaletteData = {
  labels: [],
  series: [
    {
      label: 'Department Distribution',
      data: [
        {
          name: 'Engineering',
          color: '#e11d48',
          children: [
            {
              name: 'Frontend',
              value: 35,
            },
            {
              name: 'Backend',
              value: 42,
            },
            {
              name: 'Platform',
              value: 23,
            },
          ],
        },
        {
          name: 'Sales',
          color: '#7c3aed',
          children: [
            {
              name: 'Enterprise',
              value: 38,
            },
            {
              name: 'Business',
              value: 27,
            },
            {
              name: 'SMB',
              value: 18,
            },
          ],
        },
        {
          name: 'Marketing',
          color: '#0891b2',
          children: [
            {
              name: 'Content',
              value: 20,
            },
            {
              name: 'Performance',
              value: 24,
            },
            {
              name: 'Brand',
              value: 16,
            },
          ],
        },
        {
          name: 'Operations',
          color: '#16a34a',
          children: [
            {
              name: 'Customer Support',
              value: 21,
            },
            {
              name: 'Internal Operations',
              value: 14,
            },
          ],
        },
        {
          name: 'Finance',
          color: '#ea580c',
          children: [
            {
              name: 'Accounting',
              value: 12,
            },
            {
              name: 'Planning',
              value: 9,
            },
          ],
        },
      ],
    },
  ],
} satisfies SunburstChartData & Pick<ChartData, 'labels'>;

/* -------------------------------------------------------------------------- */
/* Styles                                                                      */
/* -------------------------------------------------------------------------- */

const pageContainer = css`
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: clamp(16px, 3vw, 36px);
  box-sizing: border-box;
`;

const pageSection = css`
  width: 100%;
  margin-top: 32px;
`;

const titleH1 = css`
  margin: 0 0 8px;
  color: var(--text-color, #0f172a);
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 700;
`;

const sectionTitle = css`
  margin: 0 0 6px;
  color: var(--text-color, #0f172a);
  font-size: 1.25rem;
  font-weight: 600;
`;

const paragraph = css`
  margin: 0;
  color: var(--desc-text-color, #64748b);
  line-height: 1.55;
`;

const chartCard = css`
  width: 100%;
  min-width: 0;
  padding: clamp(12px, 2vw, 24px);
  border: 1px solid var(--border-color, #dbe4ee);
  border-radius: 14px;
  background: var(--common-color, #ffffff);
  box-sizing: border-box;
`;

const chartHeading = css`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
`;

const engineTitle = css`
  color: var(--text-color, #0f172a);
  font-size: 1rem;
  font-weight: 600;
`;

const engineLabel = css`
  color: var(--desc-text-color, #64748b);
  font-size: 0.8125rem;
`;

const chartShell = css`
  width: 100%;
  min-width: 0;
  max-width: 840px;
  margin: 12px auto 0;
`;

const codePill = css`
  color: var(--desc-text-color, #475569);
  font-family: monospace;
  font-size: 12px;
  overflow-wrap: anywhere;
`;

const customChartVariables = css`
  --sunburst-chart-primary-color: #1d4ed8;
  --sunburst-chart-secondary-color: #059669;
  --sunburst-chart-tertiary-color: #dc2626;
  --sunburst-chart-quaternary-color: #d97706;
  --sunburst-chart-quinary-color: #7c3aed;

  --sunburst-chart-label-color: #ffffff;
  --sunburst-chart-border-color: #ffffff;

  --sunburst-chart-tooltip-bg-color: #ffffff;
  --sunburst-chart-tooltip-text-color: #111827;
  --sunburst-chart-tooltip-accent-color: #1d4ed8;
`;

const softChartVariables = css`
  --sunburst-chart-primary-color: #fecdd3;
  --sunburst-chart-secondary-color: #bfdbfe;
  --sunburst-chart-tertiary-color: #bbf7d0;
  --sunburst-chart-quaternary-color: #fde68a;
  --sunburst-chart-quinary-color: #fed7aa;

  --sunburst-chart-label-color: #334155;
  --sunburst-chart-border-color: #ffffff;

  --sunburst-chart-tooltip-bg-color: #ffffff;
  --sunburst-chart-tooltip-text-color: #334155;
  --sunburst-chart-tooltip-accent-color: #7c3aed;
`;

const customColors: ChartColors = {
  series: ['#1d4ed8', '#059669', '#dc2626', '#d97706', '#7c3aed'],
  axisText: '#ffffff',
  axisLine: '#e2e8f0',
  tooltipBackground: '#ffffff',
  tooltipText: '#111827',
  tooltipBorder: '#1d4ed8',
};

/* -------------------------------------------------------------------------- */
/* Shared components                                                           */
/* -------------------------------------------------------------------------- */

const PageIntro = ({
  title,
  description,
}: {
  readonly title: string;
  readonly description: string;
}) => (
  <header>
    <Typography variant="h1" customStyles={titleH1}>
      {title}
    </Typography>
    <Typography variant="p" customStyles={paragraph}>
      {description}
    </Typography>
  </header>
);

const SectionHeading = ({
  title,
  description,
}: {
  readonly title: string;
  readonly description: string;
}) => (
  <header>
    <Typography variant="h2" customStyles={sectionTitle}>
      {title}
    </Typography>
    <Typography variant="p" customStyles={paragraph}>
      {description}
    </Typography>
  </header>
);

const SunburstItem = ({
  description,
  api,
  children,
}: {
  readonly description: string;
  readonly api?: string;
  readonly children: ReactNode;
}) => (
  <Box customStyles={chartCard}>
    <div css={chartHeading}>
      <Typography variant="span" customStyles={engineTitle}>
        Chart 2
      </Typography>
      <Typography variant="span" customStyles={engineLabel}>
        ECharts
      </Typography>
    </div>
    <Typography variant="p" customStyles={paragraph}>
      {description}
    </Typography>
    {api !== undefined && (
      <Typography variant="span" customStyles={codePill}>
        {api}
      </Typography>
    )}
    <div css={chartShell}>{children}</div>
  </Box>
);

const SingleChartSection = ({
  title,
  description,
  chartDescription,
  api,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly chartDescription: string;
  readonly api?: string;
  readonly children: ReactNode;
}) => (
  <section css={pageSection}>
    <SectionHeading title={title} description={description} />
    <SunburstItem description={chartDescription} {...(api !== undefined ? { api } : {})}>
      {children}
    </SunburstItem>
  </section>
);

/* -------------------------------------------------------------------------- */
/* Default                                                                     */
/* -------------------------------------------------------------------------- */

export const Default = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Chart"
        description="Sunburst is currently supported by Chart 2, so each example uses a full-width single-column layout."
      />

      <SingleChartSection
        title="Default Rendering"
        description="Chart 2 renders hierarchical data as concentric radial levels."
        chartDescription="Chart 2 renders the default hierarchical sunburst dataset."
        api='engine="chart-2"'
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{ height: '600px' }}
        />
      </SingleChartSection>
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Flat                                                                        */
/* -------------------------------------------------------------------------- */

export const FlatSunburst = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Flat Sunburst"
        description="A single-level dataset can use the same Sunburst API without nested children."
      />

      <SingleChartSection
        title="Flat Hierarchy"
        description="The hierarchy contains only one visible category depth."
        chartDescription="Chart 2 renders independent categories in a flat radial structure."
        api="options.nodeClick: false"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={flatSunburstData}
          effect="none"
          options={{
            showLabels: true,
            nodeClick: false,
            height: '600px',
          }}
        />
      </SingleChartSection>
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Labels                                                                      */
/* -------------------------------------------------------------------------- */

export const Labels = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Labels"
        description="Control label visibility, weight, orientation, and placement."
      />

      <SingleChartSection
        title="Default Labels"
        description="Labels are displayed inside each hierarchy segment by default."
        chartDescription="Chart 2 uses visible radial labels inside each node."
        api="options.showLabels: true"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            showLabels: true,
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Hidden Labels"
        description="Labels can be hidden while retaining hierarchy interactions and tooltips."
        chartDescription="Chart 2 renders the hierarchy without visible labels."
        api="options.showLabels: false"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            showLabels: false,
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Bold Labels"
        description="Hierarchy labels can use stronger typography."
        chartDescription="Chart 2 renders bold hierarchy labels."
        api="options.boldLabels: true"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            boldLabels: true,
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Tangential Labels"
        description="Labels can follow the circumference rather than the radial direction."
        chartDescription="Chart 2 uses tangential text rotation."
        api="options.labelRotate: 'tangential'"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            labelRotate: 'tangential',
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Outside Labels"
        description="Place labels outside the visible sectors."
        chartDescription="A smaller radius leaves room for the outside labels."
        api="options.labelPosition: 'outside'"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          data={flatSunburstData}
          effect="none"
          showDownload={false}
          options={{ labelPosition: 'outside', radius: '70%', height: '600px' }}
        />
      </SingleChartSection>
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Radius                                                                      */
/* -------------------------------------------------------------------------- */

export const Radius = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Radius"
        description="The radial footprint can be adjusted through the shared options API."
      />

      <SingleChartSection
        title="Smaller Radius"
        description="Reduce the outer radius when additional space is required around the hierarchy."
        chartDescription="Chart 2 renders the hierarchy using 75% of the available radial area."
        api="options.radius: [0, '75%']"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            radius: [0, '75%'],
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Ring Style"
        description="Provide an inner radius to create a hollow center."
        chartDescription="Chart 2 renders the sunburst as a hierarchical ring."
        api="options.radius: ['18%', '88%']"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            radius: ['18%', '88%'],
            height: '600px',
          }}
        />
      </SingleChartSection>
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Interaction                                                                 */
/* -------------------------------------------------------------------------- */

export const Interaction = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Interaction"
        description="Configure node navigation, sorting, and hierarchy emphasis."
      />

      <SingleChartSection
        title="Root Navigation"
        description="Selecting a hierarchy node promotes it to the visible root."
        chartDescription="Chart 2 uses root-to-node navigation."
        api="options.nodeClick: 'rootToNode'"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            nodeClick: 'rootToNode',
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Disabled Navigation"
        description="Node click navigation can be disabled."
        chartDescription="Chart 2 keeps the complete hierarchy visible when nodes are clicked."
        api="options.nodeClick: false"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            nodeClick: false,
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Descendant Emphasis"
        description="Hovering a node can emphasize its descendant hierarchy."
        chartDescription="Chart 2 focuses descendant nodes during emphasis."
        api="options.emphasisFocus: 'descendant'"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            emphasisFocus: 'descendant',
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Descending Sort"
        description="Nodes can be ordered by descending value."
        chartDescription="Chart 2 sorts sibling nodes from largest to smallest."
        api="options.sort: 'desc'"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            sort: 'desc',
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Input Order"
        description="Disable automatic sorting to retain the order of sibling nodes."
        chartDescription="The hierarchy follows the order supplied in the dataset."
        api="options.sort: null"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          data={commonSunburstData}
          effect="none"
          showDownload={false}
          options={{ sort: null, height: '600px' }}
        />
      </SingleChartSection>
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Tooltip                                                                     */
/* -------------------------------------------------------------------------- */

export const Tooltip = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Tooltip"
        description="Tooltip values and surface styles can be customized through chart options."
      />

      <SingleChartSection
        title="Custom Value Suffix"
        description="Append domain-specific units to tooltip values."
        chartDescription="Chart 2 formats hierarchy values using a revenue suffix."
        api="options.valueSuffix: ' million USD'"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={flatSunburstData}
          effect="none"
          options={{
            valueSuffix: ' million USD',
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Custom Tooltip Styling"
        description="Standard ECharts tooltip configuration remains available."
        chartDescription="Chart 2 uses a custom tooltip surface, border, text color, and padding."
        api="options.tooltip"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            tooltip: {
              trigger: 'item',
              backgroundColor: '#ffffff',
              borderColor: '#f5456e',
              borderWidth: 2,
              padding: 14,
              textStyle: {
                color: '#111827',
                fontSize: 13,
                fontWeight: 600,
              },
            },
          }}
        />
      </SingleChartSection>
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Segment Styles                                                              */
/* -------------------------------------------------------------------------- */

export const SegmentStyles = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Segment Styles"
        description="Customize segment colors, borders, and corner radii."
      />

      <SingleChartSection
        title="Per-Node Colors"
        description="Explicit root-node colors override the default CSS palette."
        chartDescription="Chart 2 renders department groups using custom node colors."
        api="data.series[].data[].color"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={customPaletteData}
          effect="none"
          options={{
            boldLabels: true,
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Rounded Segments"
        description="Rounded segment corners create a softer hierarchy appearance."
        chartDescription="Chart 2 renders segments with rounded corners and visible borders."
        api="options.series[0].itemStyle"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          options={{
            height: '600px',
            series: [
              {
                itemStyle: {
                  borderRadius: 8,
                  borderWidth: 3,
                  borderColor: '#ffffff',
                },
              },
            ],
          }}
        />
      </SingleChartSection>
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Effects                                                                     */
/* -------------------------------------------------------------------------- */

export const Effects = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Effects"
        description="Chart 2 supports the shared entrance effects and the standard native animation."
      />

      {SUNBURST_EFFECTS.map((effect) => (
        <SingleChartSection
          key={effect}
          title={effect === 'none' ? 'Standard' : effect}
          description={
            effect === 'none'
              ? 'Renders the standard Sunburst behavior with its standard native animation.'
              : `Applies the shared "${effect}" animation to the Sunburst hierarchy.`
          }
          chartDescription={`Chart 2 renders the Sunburst using effect="${effect}".`}
          api={`effect="${effect}"`}
        >
          <Chart
            key={`sunburst-effect-${effect}`}
            type="sunburst"
            engine="chart-2"
            showDownload={false}
            data={commonSunburstData}
            effect={effect}
            options={{
              height: '600px',
            }}
          />
        </SingleChartSection>
      ))}
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Custom Styles                                                               */
/* -------------------------------------------------------------------------- */

export const CustomStyles = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Custom Styles"
        description="Semantic Sunburst CSS variables control palette, labels, borders, and tooltip colors."
      />

      <SingleChartSection
        title="Shared Color Properties"
        description="Use the shared palette and radial label, border and tooltip colors."
        chartDescription="Root branches use the palette in order and descendants inherit their branch color."
        api="colors"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          data={commonSunburstData}
          colors={customColors}
          effect="none"
          showDownload={false}
          options={{ height: '600px', boldLabels: true }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Custom Variables"
        description="Override the complete Sunburst palette through renderer container styles."
        chartDescription="Chart 2 uses the custom blue, green, red, amber, and violet palette."
        api="customStyles.container"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          customStyles={{
            container: customChartVariables,
          }}
          options={{
            boldLabels: true,
            height: '600px',
          }}
        />
      </SingleChartSection>

      <SingleChartSection
        title="Soft Palette"
        description="Pastel CSS variables create a softer visualization."
        chartDescription="Chart 2 uses a pastel hierarchy palette with dark labels."
        api="customStyles.container"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          showDownload={false}
          data={commonSunburstData}
          effect="none"
          customStyles={{
            container: softChartVariables,
          }}
          options={{
            boldLabels: true,
            height: '600px',
          }}
        />
      </SingleChartSection>
    </div>
  </main>
);

/* -------------------------------------------------------------------------- */
/* Download                                                                    */
/* -------------------------------------------------------------------------- */

const DOWNLOAD_PLACEMENTS: DownloadPlacement[] = [
  'top-right',
  'top-left',
  'bottom-left',
  'bottom-right',
];

export const Download = () => (
  <main role="main">
    <div css={pageContainer}>
      <PageIntro
        title="Sunburst Download"
        description="Shared Chart download controls work with the Chart 2 Sunburst renderer."
      />

      {DOWNLOAD_PLACEMENTS.map((placement) => (
        <SingleChartSection
          key={placement}
          title={placement}
          description="Position the download action using the shared renderer API."
          chartDescription="Downloads use the configured chart filename."
          api={`downloadPlacement="${placement}"`}
        >
          <Chart
            type="sunburst"
            engine="chart-2"
            data={commonSunburstData}
            effect="none"
            showDownload
            downloadPlacement={placement}
            options={{ height: '600px', fileName: 'sunburst-distribution' }}
          />
        </SingleChartSection>
      ))}

      <SingleChartSection
        title="Download Disabled"
        description="Hide the download control without altering the Sunburst hierarchy."
        chartDescription="The download action is not rendered."
        api="showDownload={false}"
      >
        <Chart
          type="sunburst"
          engine="chart-2"
          data={commonSunburstData}
          effect="none"
          showDownload={false}
          options={{ height: '600px' }}
        />
      </SingleChartSection>
    </div>
  </main>
);
