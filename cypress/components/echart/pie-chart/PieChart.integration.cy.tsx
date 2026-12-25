/** @jsxImportSource @emotion/react */
import { PieChart } from '@/components/echarts/components';
import { css } from '@emotion/react';
import BasePieChart from '@/components/echarts/components/pie-chart/base/BasePieChart';
import type { PieChartEffect } from '@/components/echarts/components/pie-chart/PieChart.types';

const labels = ['Revenue', 'Costs', 'Profit'];
const mockData = { data: { labels, data: [45, 30, 25] } };
const getChart = () => cy.get('[data-testid="echarts-pie-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

describe('ECharts PieChart — integration', () => {
  const effects: PieChartEffect[] = [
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
      cy.customMount(<PieChart {...mockData} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });
  it('renders labeled data', () => {
    cy.customMount(<PieChart {...mockData} />);
    getRenderedChart().should('exist');
  });
  it('renders single point', () => {
    cy.customMount(<PieChart data={{ labels: ['Only'], data: [10] }} />);
    getRenderedChart().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<PieChart data={{ labels: [], data: [] }} />);
    getChart().should('exist');
  });
  it('applies custom styles', () => {
    cy.customMount(
      <PieChart
        {...mockData}
        className="custom-pie"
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
      .should('have.class', 'custom-pie')
      .and('have.css', 'padding', '20px')
      .and('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });
  it('applies semantic colors', () => {
    cy.customMount(
      <PieChart
        {...mockData}
        colors={{
          series: ['var(--test-slice)', '#2563eb'],
          border: '#ffffff',
          label: '#111827',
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
    cy.customMount(<PieChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });
  it('renders custom options', () => {
    cy.customMount(
      <PieChart
        {...mockData}
        effect="bounce"
        options={{
          animation: false,
          crosshair: true,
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
    cy.customMount(<PieChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });
  it('renders base with omitted optional props', () => {
    cy.customMount(<BasePieChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });
  it('renders base with explicit renderer styles', () => {
    cy.customMount(
      <BasePieChart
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
    cy.customMount(<PieChart {...mockData} chartId="custom-pie" />);
    getRenderedChart().should('exist');
  });

  it('enables crosshair', () => {
    cy.customMount(<PieChart {...mockData} options={{ crosshair: true }} />);
    getChart().should('have.attr', 'data-crosshair', 'true');
    getRenderedChart().should('exist');
  });
});
