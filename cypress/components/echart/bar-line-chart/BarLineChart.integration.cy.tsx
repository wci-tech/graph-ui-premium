/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseBarLineChart from '@/components/echarts/components/bar-line-chart/base/BaseBarLineChart';
import { BarLineChart } from '@/components/echarts/components';
import type { BarLineChartProps } from '@/components/echarts/components/bar-line-chart/BarLineChart.types';

const labels = ['Jan', 'Feb', 'Mar', 'Apr'];
const series = [
  { label: 'Sales', type: 'bar' as const, data: [30, 45, 35, 60] },
  { label: 'Trend', type: 'line' as const, data: [25, 40, 40, 50] },
];
const mockData: BarLineChartProps = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-bar-line-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

const effects = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const;

describe('ECharts BarLineChart — Integration', () => {
  (['basic', 'smooth'] as const).forEach((appearance) => {
    it(`renders ${appearance} appearance`, () => {
      cy.customMount(<BarLineChart {...mockData} appearance={appearance} />);
      getChart().should('have.attr', 'data-appearance', appearance);
      getRenderedChart().should('exist');
    });
  });
  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<BarLineChart {...mockData} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });
  it('renders mixed series', () => {
    cy.customMount(<BarLineChart {...mockData} />);
    getRenderedChart().should('exist');
  });
  it('renders single point', () => {
    cy.customMount(
      <BarLineChart
        data={{ labels: ['Jan'], series: [{ label: 'Sales', type: 'bar', data: [30] }] }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<BarLineChart data={{ labels: [], series: [] }} />);
    getChart().should('exist');
  });
  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <BarLineChart
        {...mockData}
        className="custom-chart"
        customStyles={{
          wrapper: css`
            padding: 20px;
          `,
          chart: css`
            opacity: 1;
          `,
        }}
        rendererCustomStyles={{
          container: css`
            margin-top: 12px;
          `,
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );
    getChart().should('have.class', 'custom-chart');
    getChart().should('have.css', 'padding', '20px');
    getChart().should('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });
  it('supports semantic colors', () => {
    cy.customMount(
      <BarLineChart
        {...mockData}
        colors={{
          series: ['#2563eb', '#e11d48'],
          axisText: '#111827',
          axisLine: '#64748b',
          grid: '#e2e8f0',
          tooltipBackground: '#ffffff',
          tooltipText: '#111827',
          tooltipBorder: '#64748b',
          trendUp: '#16a34a',
          trendDown: '#dc2626',
          trendNeutral: '#64748b',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('supports empty palette', () => {
    cy.customMount(<BarLineChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });
  it('supports custom options and disabled trend points', () => {
    cy.customMount(
      <BarLineChart
        {...mockData}
        effect="bounce"
        showTrendPoints={false}
        options={{
          animation: false,
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: false,
          crosshair: true,
          barWidth: 24,
          alignLineToBars: false,
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('supports legacy bar alignment option', () => {
    cy.customMount(<BarLineChart {...mockData} options={{ touchBarTop: false }} />);
    getRenderedChart().should('exist');
  });
  it('supports explicit download placement', () => {
    cy.customMount(<BarLineChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });
  it('renders base component with omitted defaults', () => {
    cy.customMount(<BaseBarLineChart {...mockData} />);
    getChart().should('have.attr', 'data-appearance', 'smooth');
    getChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });
  it('supports explicit chartId', () => {
    cy.customMount(<BarLineChart {...mockData} chartId="custom-bar-line" />);
    getRenderedChart().should('exist');
  });
});
