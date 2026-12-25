/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseBarChart from '@/components/chartjs/components/bar-chart/base/BaseBarChart';
import type { BarChartEffect } from '@/components/chartjs/components/bar-chart/BarChart.types';

import { BarChart } from '@/components/chartjs/components';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { labels, data: series };
const getBarChart = () => cy.get('[data-testid="bar-chart-test-id"]');
const getRenderedChart = () => getBarChart().find('canvas').first();

const effects: BarChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('ChartJS BarChart — Integration', () => {
  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<BarChart {...mockData} effect={effect} />);
      getBarChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });

  it('renders multiple series', () => {
    cy.customMount(<BarChart {...mockData} />);
    getRenderedChart().should('exist');
  });

  it('renders a single point', () => {
    cy.customMount(<BarChart labels={['Jan']} data={[{ label: 'Revenue', data: [30] }]} />);
    getRenderedChart().should('exist');
  });

  it('renders empty data safely', () => {
    cy.customMount(<BarChart labels={[]} data={[]} />);
    getBarChart().should('exist');
  });

  it('renders horizontal bars', () => {
    cy.customMount(<BarChart {...mockData} options={{ horizontal: true }} />);
    getRenderedChart().should('exist');
  });

  it('renders vertical bars', () => {
    cy.customMount(<BarChart {...mockData} options={{ horizontal: false }} />);
    getRenderedChart().should('exist');
  });

  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <BarChart
        {...mockData}
        className="custom-bar-chart"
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
    getBarChart().should('have.class', 'custom-bar-chart').and('have.css', 'padding', '20px');
    getRenderedChart().should('exist');
  });

  it('renders custom series and semantic colors', () => {
    cy.customMount(
      <BarChart
        labels={labels}
        data={[
          {
            ...series[0]!,
            color: 'var(--bar-test-color)',
            borderRadius: 4,
            barWidth: 18,
            borderWidth: 2,
            maxBarWidth: 30,
            categoryPercentage: 0.8,
            barPercentage: 0.9,
          },
        ]}
        customStyles={{
          wrapper: css`
            --bar-test-color: #e11d48;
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

  it('renders with empty palette', () => {
    cy.customMount(<BarChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });

  it('renders custom options and crosshair', () => {
    cy.customMount(
      <BarChart
        {...mockData}
        effect="bounce"
        options={{
          animation: { duration: 0 },
          categoryPercentage: 0.8,
          barPercentage: 0.9,
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: false,
          crosshair: true,
          barWidth: 20,
          chartBackground: '#f8fafc',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<BarChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });

  it('renders base component without optional props', () => {
    cy.customMount(<BaseBarChart {...mockData} />);
    getRenderedChart().should('exist');
  });

  it('renders base component with explicit options and styles', () => {
    cy.customMount(
      <BaseBarChart
        {...mockData}
        effect="bounce"
        options={{ horizontal: true }}
        customStyles={{
          wrapper: css`
            padding: 8px;
          `,
          chart: css`
            opacity: 1;
          `,
        }}
        rendererCustomStyles={{
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
});
