/** @jsxImportSource @emotion/react */
import { PieChart } from '@/components/chartjs/components';
import { css } from '@emotion/react';
import BasePieChart from '@/components/chartjs/components/pie-chart/base/BasePieChart';
import type { PieChartEffect } from '@/components/chartjs/components/pie-chart/PieChart.types';

const labels = ['Revenue', 'Costs', 'Profit'];
const mockData = { labels, data: [45, 30, 25] };
const getChart = () => cy.get('[data-testid="pie-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas').first();

describe('ChartJS PieChart — integration', () => {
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
    cy.customMount(<PieChart {...mockData} label="Revenue" />);
    getRenderedChart().should('exist');
  });
  it('renders single point', () => {
    cy.customMount(<PieChart labels={['Only']} data={[10]} />);
    getRenderedChart().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<PieChart labels={[]} data={[]} />);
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
          animation: { duration: 0 },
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
  it('merges explicit animation without effect', () => {
    cy.customMount(<PieChart {...mockData} options={{ animation: { duration: 0 } }} />);
    getRenderedChart().should('exist');
  });
  it('supports explicit download placement', () => {
    cy.customMount(<PieChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });
  it('renders base with omitted optional props', () => {
    cy.customMount(<BasePieChart {...mockData} />);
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

  it('enables crosshair', () => {
    cy.customMount(<PieChart {...mockData} options={{ crosshair: true }} />);
    getChart().should('have.attr', 'data-crosshair', 'true');
    getRenderedChart().should('exist');
  });
  it('accepts disabled animation', () => {
    cy.customMount(
      <PieChart
        {...mockData}
        options={
          { animation: false } as unknown as NonNullable<
            React.ComponentProps<typeof PieChart>['options']
          >
        }
      />,
    );
    getRenderedChart().should('exist');
  });
});
