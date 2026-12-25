/** @jsxImportSource @emotion/react */
import { ScatterLineChart } from '@/components/echarts/components';
import type { ScatterLineChartProps } from '@/components/echarts/components/scatter-line-chart/ScatterLineChart.types';

const data: ScatterLineChartProps['data'] = {
  series: [
    {
      label: 'Series A',
      data: [
        [1, 12],
        [2, 20],
        [3, 15],
      ],
    },
  ],
};
const getChart = () => cy.get('[data-testid="echarts-scatter-line-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('ScatterLineChart — a11y', () => {
  it('renders the chart', () => {
    cy.customMount(<ScatterLineChart data={data} />);
    getChart().should('be.visible');
    getCanvas().should('be.visible');
  });

  it('uses default appearance and effect', () => {
    cy.customMount(<ScatterLineChart data={data} />);
    getChart()
      .should('have.attr', 'data-appearance', 'smooth')
      .and('have.attr', 'data-effect', 'none');
  });

  it('supports custom test id', () => {
    cy.customMount(<ScatterLineChart data={data} testId="custom-scatter-line" />);
    cy.get('[data-testid="custom-scatter-line"]').should('exist');
  });

  it('supports explicit appearance', () => {
    cy.customMount(<ScatterLineChart data={data} appearance="basic" />);
    getChart().should('have.attr', 'data-appearance', 'basic');
  });

  it('shows download by default', () => {
    cy.customMount(<ScatterLineChart data={data} />);
    getChart().contains('Download').should('exist');
  });

  it('hides download', () => {
    cy.customMount(<ScatterLineChart data={data} showDownload={false} />);
    getCanvas().should('exist');
    getChart().contains('Download').should('not.exist');
  });
});
