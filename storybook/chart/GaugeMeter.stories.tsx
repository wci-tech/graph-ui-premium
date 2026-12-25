/** @jsxImportSource @emotion/react */

import type { ReactNode } from 'react';

import { css } from '@emotion/react';
import type { Meta } from '@storybook/react';
import { Box, Typography } from '@wci-tech/core-ui-premium';

import { Chart } from '@/charts/Chart';
import type {
  ChartColors,
  ChartCustomStyles,
  ChartData,
  ChartEffect,
  ChartOptions,
  DownloadPlacement,
} from '@/engines/engine.types';

const meta: Meta<typeof Chart> = {
  title: 'components/Charts/GaugeMeterChart',
  component: Chart,
  parameters: { layout: 'fullscreen' },
};

export default meta;

/* -------------------------------------------------------------------------- */
/* Data                                                                       */
/* -------------------------------------------------------------------------- */

const commonData: ChartData = {
  labels: ['Score', 'Remaining'],
  series: [{ label: 'Score', data: [711, 289] }],
};

const percentageData: ChartData = {
  labels: ['Progress', 'Remaining'],
  series: [{ label: 'Progress', data: [75, 25] }],
};

const riskData: ChartData = {
  labels: ['Low', 'Moderate', 'High', 'Critical'],
  series: [{ label: 'Risk Score', data: [250, 250, 250, 250] }],
};

const progressiveData: ChartData = {
  labels: [
    '0–10',
    '10–20',
    '20–30',
    '30–40',
    '40–50',
    '50–60',
    '60–70',
    '70–80',
    '80–90',
    '90–100',
  ],
  series: [{ label: 'Progressive Score', data: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10] }],
};

const speedData: ChartData = {
  labels: ['Cruising', 'Fast', 'Limit'],
  series: [{ label: 'Speed', data: [60, 40, 20] }],
};

const progressColors: ChartColors = {
  series: ['#2563EB', 'var(--wci-chart-grid)'],
  axisLine: '#2563EB',
};

const riskColors: ChartColors = {
  series: ['#0D9488', '#D97706', '#EA580C', '#DC2626'],
  axisLine: '#EA580C',
};

const speedColors: ChartColors = {
  series: ['#0D9488', '#0284C7', '#DC2626'],
  axisLine: '#0284C7',
};

/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

const pageContainer = css`
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: clamp(16px, 3vw, 36px);
  box-sizing: border-box;
`;

const titleH1 = css`
  margin: 0 0 8px;
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 700;
  color: var(--text-color, #1e293b);
`;

const titleH2 = css`
  margin: 0 0 6px;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-color, #1e293b);
`;

const descriptionStyle = css`
  margin: 0 0 18px;
  color: var(--desc-text-color, #64748b);
  line-height: 1.55;
`;

const pageSection = css`
  margin-top: 32px;
`;

const comparisonGrid = css`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: 20px;
  align-items: stretch;
`;

const chartCard = css`
  min-width: 0;
  padding: clamp(12px, 2vw, 20px);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 14px;
  background: var(--common-color, #fff);
  box-sizing: border-box;
`;

const chartHeading = css`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 4px;
`;

const engineTitle = css`
  color: var(--text-color, #1e293b);
  font-weight: 600;
  font-size: 1rem;
`;

const engineLabel = css`
  color: var(--desc-text-color, #64748b);
  font-size: 0.8125rem;
`;

const chartShell = css`
  width: 100%;
  max-width: 420px;
  min-width: 0;
  margin: 0 auto;
`;

const customGaugeMeterVariables = css`
  --wci-chart-blue: #2563eb;
  --wci-chart-teal: #93c5fd;
  --wci-chart-green: #059669;
  --wci-chart-orange: #d97706;
  --wci-chart-red: #dc2626;
  --wci-chart-purple: #7c3aed;
  --wci-chart-magenta: #db2777;
  --wci-chart-cyan: #0891b2;
  --wci-chart-yellow: #ca8a04;
  --wci-chart-axis-text: #334155;
  --wci-chart-axis-line: #1e3a8a;
  --wci-chart-grid: #dbeafe;
  --wci-chart-tooltip-background: #111827;
  --wci-chart-tooltip-text: #ffffff;
  --wci-chart-tooltip-border: #334155;
  border-radius: 12px;
  background: #eff6ff;
`;

const darkGaugeMeterVariables = css`
  --wci-chart-blue: #60a5fa;
  --wci-chart-teal: #2dd4bf;
  --wci-chart-green: #34d399;
  --wci-chart-orange: #fbbf24;
  --wci-chart-red: #fb7185;
  --wci-chart-purple: #a78bfa;
  --wci-chart-magenta: #f472b6;
  --wci-chart-cyan: #22d3ee;
  --wci-chart-yellow: #fde047;
  --wci-chart-axis-text: #e2e8f0;
  --wci-chart-axis-line: #f8fafc;
  --wci-chart-grid: #475569;
  --wci-chart-tooltip-background: #020617;
  --wci-chart-tooltip-text: #ffffff;
  --wci-chart-tooltip-border: #475569;
  border-radius: 12px;
  background: #0f172a;
`;

/* -------------------------------------------------------------------------- */
/* Shared comparison                                                          */
/* -------------------------------------------------------------------------- */

type SharedGaugeEffect = Extract<
  ChartEffect,
  | 'none'
  | 'bounce'
  | 'wobble'
  | 'elastic'
  | 'progressive-trace'
  | 'elastic-glide'
  | 'staggered-reveal'
>;

interface ComparisonProps {
  readonly data?: ChartData;
  readonly options?: ChartOptions;
  readonly chart1Options?: ChartOptions;
  readonly chart2Options?: ChartOptions;
  readonly colors?: ChartColors;
  readonly effect?: SharedGaugeEffect;
  readonly customStyles?: ChartCustomStyles;
  readonly showDownload?: boolean;
  readonly downloadPlacement?: DownloadPlacement;
}

const GaugePage = ({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
}) => (
  <main css={pageContainer}>
    <Typography variant="h1" customStyles={titleH1}>
      {title}
    </Typography>
    <Typography variant="p" customStyles={descriptionStyle}>
      {description}
    </Typography>
    {children}
  </main>
);

const GaugeSection = ({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
}) => (
  <section css={pageSection}>
    <Typography variant="h2" customStyles={titleH2}>
      {title}
    </Typography>
    <Typography variant="p" customStyles={descriptionStyle}>
      {description}
    </Typography>
    {children}
  </section>
);

const GaugeComparison = ({
  data = commonData,
  options,
  chart1Options,
  chart2Options,
  colors,
  effect = 'none',
  customStyles,
  showDownload = false,
  downloadPlacement = 'top-right',
}: ComparisonProps) => (
  <div css={comparisonGrid}>
    {(['chart-1', 'chart-2'] as const).map((engine) => (
      <Box key={engine} customStyles={chartCard}>
        <div css={chartHeading}>
          <Typography variant="span" customStyles={engineTitle}>
            {engine === 'chart-1' ? 'Chart 1' : 'Chart 2'}
          </Typography>
          <Typography variant="span" customStyles={engineLabel}>
            {engine === 'chart-1' ? 'Chart.js' : 'ECharts'}
          </Typography>
        </div>
        <div css={chartShell}>
          <Chart
            type="gauge"
            engine={engine}
            data={data}
            effect={effect}
            showDownload={showDownload}
            downloadPlacement={downloadPlacement}
            {...(colors ? { colors } : {})}
            {...(customStyles ? { customStyles } : {})}
            options={{
              height: 360,
              isBoxVisible: false,
              ...options,
              ...(engine === 'chart-1' ? chart1Options : chart2Options),
            }}
          />
        </div>
      </Box>
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/* Default rendering                                                          */
/* -------------------------------------------------------------------------- */

export const DefaultRendering = () => (
  <GaugePage
    title="Gauge Meter"
    description="Compare the same gauge data, scale and reading across both native chart engines."
  >
    <GaugeComparison options={{ value: 711, min: 0, max: 1000, label: 'Score' }} />

    <GaugeSection
      title="Completion"
      description="A clear progress arc against a neutral remaining track."
    >
      <GaugeComparison
        data={percentageData}
        colors={progressColors}
        options={{ value: 75, max: 100, unit: '%', label: 'Completion' }}
      />
    </GaugeSection>

    <GaugeSection
      title="Speedometer"
      description="A 270° dial with a bounded scale, multiple thresholds and a unit."
    >
      <GaugeComparison
        data={speedData}
        colors={speedColors}
        options={{
          height: 400,
          value: 78,
          min: 0,
          max: 120,
          unit: ' km/h',
          label: 'Speed',
          startAngle: 225,
          endAngle: -45,
          splitNumber: 6,
        }}
      />
    </GaugeSection>
  </GaugePage>
);

/* -------------------------------------------------------------------------- */
/* Effects                                                                    */
/* -------------------------------------------------------------------------- */

const EffectComparison = ({
  title,
  description,
  effect,
}: {
  readonly title: string;
  readonly description: string;
  readonly effect: SharedGaugeEffect;
}) => (
  <GaugePage title={title} description={description}>
    <GaugeComparison
      colors={progressColors}
      effect={effect}
      options={{ value: 711, max: 1000, label: 'Score' }}
    />
  </GaugePage>
);

export const RevealEffect = () => (
  <EffectComparison
    title="Progressive Trace"
    description="Observe the progressive gauge reveal in both engines."
    effect="progressive-trace"
  />
);

export const BounceEffect = () => (
  <EffectComparison
    title="Bounce"
    description="Compare the shared bounce effect."
    effect="bounce"
  />
);

export const WobbleEffect = () => (
  <EffectComparison
    title="Wobble"
    description="Compare the shared wobble effect."
    effect="wobble"
  />
);

export const ElasticEffect = () => (
  <EffectComparison
    title="Elastic"
    description="Compare the shared elastic effect."
    effect="elastic"
  />
);

export const ElasticGlideEffect = () => (
  <EffectComparison
    title="Elastic Glide"
    description="Compare the shared elastic glide effect."
    effect="elastic-glide"
  />
);

export const StaggeredRevealEffect = () => (
  <EffectComparison
    title="Staggered Reveal"
    description="Compare the shared staggered reveal effect."
    effect="staggered-reveal"
  />
);

/* -------------------------------------------------------------------------- */
/* Custom options                                                             */
/* -------------------------------------------------------------------------- */

export const CustomOptions = () => (
  <GaugePage
    title="Gauge Meter Options"
    description="Compare common gauge properties and engine-specific arc controls."
  >
    <GaugeSection
      title="Percentage Gauge"
      description="A value of 75 on a 0–100 scale, with the percentage unit."
    >
      <GaugeComparison
        data={percentageData}
        colors={progressColors}
        options={{ value: 75, max: 100, unit: '%', label: 'Progress' }}
      />
    </GaugeSection>
    <GaugeSection
      title="Hidden Scale Labels"
      description="Hide numeric labels and ticks without changing the gauge reading."
    >
      <GaugeComparison
        options={{
          value: 711,
          max: 1000,
          label: 'Score',
          showBoundaryLabels: false,
          showSegmentLabels: false,
        }}
      />
    </GaugeSection>
    <GaugeSection
      title="Thin Gauge Arc"
      description="Chart.js uses cutout; ECharts uses axis-line width."
    >
      <GaugeComparison
        colors={progressColors}
        options={{ value: 711, max: 1000, label: 'Thin arc' }}
        chart1Options={{ cutout: '94%' }}
        chart2Options={{ axisLineWidth: 10 }}
      />
    </GaugeSection>
    <GaugeSection
      title="Thick Gauge Arc"
      description="A thicker track, using the native arc-width option for each engine."
    >
      <GaugeComparison
        colors={riskColors}
        data={riskData}
        options={{ value: 543, max: 1000, label: 'Thick arc' }}
        chart1Options={{ cutout: '78%' }}
        chart2Options={{ axisLineWidth: 32 }}
      />
    </GaugeSection>
    <GaugeSection
      title="Custom Pointer"
      description="The same pointer color, length and width are passed to both gauges."
    >
      <GaugeComparison
        colors={{ ...progressColors, axisLine: '#DC2626' }}
        options={{ value: 711, max: 1000, label: 'Score', pointerLength: '65%', pointerWidth: 8 }}
      />
    </GaugeSection>
    <GaugeSection
      title="Custom Score Label"
      description="Custom text color and a regular-weight score."
    >
      <GaugeComparison
        colors={{ axisText: '#1D4ED8' }}
        options={{
          value: 711,
          max: 1000,
          label: 'Performance',
          boldScore: false,
          boundaryLabelColor: '#1D4ED8',
        }}
      />
    </GaugeSection>
    <GaugeSection
      title="Progressive Scale"
      description="Ten equal segments with a coordinated threshold palette."
    >
      <GaugeComparison
        data={progressiveData}
        colors={{
          series: [
            '#DC2626',
            '#DC2626',
            '#EA580C',
            '#EA580C',
            '#D97706',
            '#D97706',
            '#0284C7',
            '#0284C7',
            '#0D9488',
            '#0D9488',
          ],
          axisLine: '#D97706',
        }}
        effect="progressive-trace"
        options={{ value: 45, min: 0, max: 100, label: 'Progress' }}
      />
    </GaugeSection>
    <GaugeSection title="Risk Level" description="Four equal bands and a reading of 543.">
      <GaugeComparison
        data={riskData}
        colors={riskColors}
        options={{ value: 543, max: 1000, label: 'Risk level', boldScore: true }}
      />
    </GaugeSection>
    <GaugeSection
      title="Segment Boundaries"
      description="Show cumulative threshold values independently of the regular scale."
    >
      <GaugeComparison
        data={riskData}
        colors={riskColors}
        options={{
          value: 543,
          max: 1000,
          label: 'Risk level',
          showBoundaryLabels: false,
          showSegmentLabels: true,
        }}
      />
    </GaugeSection>
    <GaugeSection
      title="Custom Range"
      description="The segment widths are proportional to a range from −20 to 40, with a reading of 18."
    >
      <GaugeComparison
        data={percentageData}
        colors={progressColors}
        options={{
          min: -20,
          max: 40,
          value: 18,
          unit: ' °C',
          label: 'Temperature',
          splitNumber: 6,
        }}
      />
    </GaugeSection>
    <GaugeSection
      title="Custom CSS Variables"
      description="Both engines inherit the same palette from the outer renderer container."
    >
      <GaugeComparison
        colors={{ axisLine: 'var(--wci-chart-axis-line)' }}
        customStyles={{ container: customGaugeMeterVariables }}
        options={{ value: 711, max: 1000, label: 'Custom palette' }}
      />
    </GaugeSection>
    <GaugeSection
      title="Dark Background"
      description="High-contrast scale and pointer on a dark surface."
    >
      <GaugeComparison
        colors={{ axisLine: 'var(--wci-chart-axis-line)' }}
        customStyles={{ container: darkGaugeMeterVariables }}
        options={{ value: 711, max: 1000, label: 'Score', chartBackground: '#0f172a' }}
      />
    </GaugeSection>
  </GaugePage>
);

/* -------------------------------------------------------------------------- */
/* Download placement                                                        */
/* -------------------------------------------------------------------------- */

const downloadPlacements: DownloadPlacement[] = [
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
];

export const DownloadPlacements = () => (
  <GaugePage
    title="Download Placement"
    description="Verify all four supported download positions in the gauge layout."
  >
    {downloadPlacements.map((placement) => (
      <GaugeSection
        key={placement}
        title={placement.replace('-', ' ')}
        description="Both engines use the same renderer download placement."
      >
        <GaugeComparison
          showDownload
          downloadPlacement={placement}
          options={{ value: 711, label: 'Score', fileName: 'gauge-meter' }}
        />
      </GaugeSection>
    ))}
  </GaugePage>
);
