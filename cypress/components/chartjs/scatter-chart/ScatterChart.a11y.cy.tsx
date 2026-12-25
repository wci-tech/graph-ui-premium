/** @jsxImportSource @emotion/react */
import ScatterChart from '@/components/chartjs/components/scatter-chart/ScatterChart';
import type { ScatterChartProps } from '@/components/chartjs/components/scatter-chart/ScatterChart.types';

const data: ScatterChartProps['data'] = [
  {
    label: 'Series A',
    data: [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
      { x: 5, y: 6 },
    ],
  },
  { label: 'Series B', data: [{ x: 2, y: 4 }] },
];
const getChart = () => cy.get('[data-testid="scatter-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('ScatterChart — Accessibility', () => {
  it('renders the chart', () => {
    cy.customMount(<ScatterChart data={data} />);
    getChart().should('be.visible');
    getCanvas().should('exist');
  });
  it('supports a custom test id', () => {
    cy.customMount(<ScatterChart data={data} testId="custom-scatter" />);
    cy.get('[data-testid="custom-scatter"]').should('be.visible');
  });
  it('uses default effect and crosshair', () => {
    cy.customMount(<ScatterChart data={data} />);
    getChart().should('have.attr', 'data-effect', 'none');
    getChart().should('have.attr', 'data-crosshair', 'false');
  });
  it('supports explicit effect and crosshair', () => {
    cy.customMount(<ScatterChart data={data} effect="bounce" options={{ crosshair: true }} />);
    getChart().should('have.attr', 'data-effect', 'bounce');
    getChart().should('have.attr', 'data-crosshair', 'true');
  });
  it('shows download by default', () => {
    cy.customMount(<ScatterChart data={data} />);
    getChart().contains('Download').should('exist');
  });
  it('hides download when disabled', () => {
    cy.customMount(<ScatterChart data={data} showDownload={false} />);
    getChart().contains('Download').should('not.exist');
  });
});
