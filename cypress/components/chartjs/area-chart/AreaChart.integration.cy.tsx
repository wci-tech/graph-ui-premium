/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';

import { AreaChart } from '@/components/chartjs/components';
import type { AreaChartEffect } from '@/components/chartjs/components/area-chart/AreaChart.types';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { labels, data: series };
const getAreaChart = () => cy.get('[data-testid="area-chart-test-id"]');
const getRenderedChart = () => getAreaChart().find('canvas').first();

const effects: AreaChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('ChartJS AreaChart — Integration', () => {
  (['basic', 'smooth'] as const).forEach((appearance) => {
    it(`renders ${appearance} appearance`, () => {
      cy.customMount(<AreaChart {...mockData} appearance={appearance} />);
      getAreaChart().should('have.attr', 'data-appearance', appearance);
      getRenderedChart().should('exist');
    });
  });

  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<AreaChart {...mockData} effect={effect} />);
      getAreaChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });

  it('renders multiple series', () => {
    cy.customMount(<AreaChart {...mockData} />);
    getRenderedChart().should('exist');
  });

  it('renders a single point', () => {
    cy.customMount(<AreaChart labels={['Jan']} data={[{ label: 'Revenue', data: [30] }]} />);
    getRenderedChart().should('exist');
  });

  it('renders empty data safely', () => {
    cy.customMount(<AreaChart labels={[]} data={[]} />);
    getAreaChart().should('exist');
  });

  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <AreaChart
        {...mockData}
        className="custom-area-chart"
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
        }}
      />,
    );
    getAreaChart()
      .should('have.class', 'custom-area-chart')
      .and('have.css', 'padding', '20px')
      .and('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });

  it('renders custom series and semantic colors', () => {
    cy.customMount(
      <AreaChart
        labels={labels}
        data={[
          {
            ...series[0]!,
            color: 'var(--area-test-line)',
            pointColor: '#ffffff',
            pointRadius: 4,
            borderWidth: 3,
            pointHoverRadius: 6,
            tension: 0.2,
          },
        ]}
        customStyles={{
          wrapper: css`
            --area-test-line: #e11d48;
          `,
        }}
        colors={{
          series: ['#2563eb'],
          axisText: '#111827',
          axisLine: '#64748b',
          grid: '#e2e8f0',
          tooltipBackground: '#ffffff',
          tooltipText: '#111827',
          tooltipBorder: '#64748b',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('renders with empty palette and default colors', () => {
    cy.customMount(<AreaChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });

  it('renders custom chart options and crosshair', () => {
    cy.customMount(
      <AreaChart
        {...mockData}
        effect="bounce"
        options={{
          animation: { duration: 0 },
          showLegend: true,
          boldLabels: true,
          isBoxVisible: false,
          crosshair: true,
          scales: { y: { stacked: true }, x: { grid: { display: false } } },
        }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<AreaChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });
});
