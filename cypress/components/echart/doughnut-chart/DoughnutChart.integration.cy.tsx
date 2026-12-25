/** @jsxImportSource @emotion/react */
import { DoughnutChart } from '@/components/echarts/components';
import { css } from '@emotion/react';
import BaseDoughnutChart from '@/components/echarts/components/doughnut-chart/base/BaseDoughnutChart';
import type { DoughnutChartEffect } from '@/components/echarts/components/doughnut-chart/DoughnutChart.types';

const labels = ['Revenue', 'Costs', 'Profit'];
const series = [
  { label: 'Current', data: [45, 30, 25] },
  { label: 'Previous', data: [40, 35, 25] },
];
const mockData = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-doughnut-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

describe('ECharts DoughnutChart — integration', () => {
  const effects: DoughnutChartEffect[] = [
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ];
  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<DoughnutChart {...mockData} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });
  it('renders multiple series', () => {
    cy.customMount(<DoughnutChart {...mockData} />);
    getRenderedChart().should('exist');
  });
  it('renders single point', () => {
    cy.customMount(
      <DoughnutChart data={{ labels: ['Only'], series: [{ label: 'One', data: [10] }] }} />,
    );
    getRenderedChart().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<DoughnutChart data={{ labels: [], series: [] }} />);
    getChart().should('exist');
  });
  it('applies custom styles', () => {
    cy.customMount(
      <DoughnutChart
        {...mockData}
        className="custom-doughnut"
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
    getChart()
      .should('have.class', 'custom-doughnut')
      .and('have.css', 'padding', '20px')
      .and('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });
  it('applies semantic colors', () => {
    cy.customMount(
      <DoughnutChart
        {...mockData}
        colors={{
          series: ['var(--test-slice)', '#2563eb'],
          border: '#ffffff',
          legendText: '#111827',
          tooltipBackground: '#ffffff',
          tooltipText: '#111827',
          tooltipBorder: '#64748b',
        }}
        customStyles={{
          wrapper: css`
            --test-slice: #e11d48;
          `,
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('accepts empty palette', () => {
    cy.customMount(<DoughnutChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });
  it('renders custom options', () => {
    cy.customMount(
      <DoughnutChart
        {...mockData}
        effect="bounce"
        options={{
          animation: false,
          innerRadius: '40%',
          outerRadius: '80%',
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: false,
          chartBackground: '#ffffff',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('supports explicit download placement', () => {
    cy.customMount(<DoughnutChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });
  it('renders base with omitted optional props', () => {
    cy.customMount(<BaseDoughnutChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });
  it('renders base with explicit renderer styles', () => {
    cy.customMount(
      <BaseDoughnutChart
        {...mockData}
        effect="none"
        rendererCustomStyles={{
          chart: css`
            opacity: 1;
          `,
        }}
        customStyles={{
          chart: css`
            opacity: 1;
          `,
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('renders explicit chartId', () => {
    cy.customMount(<DoughnutChart {...mockData} chartId="custom-doughnut" />);
    getRenderedChart().should('exist');
  });
});
