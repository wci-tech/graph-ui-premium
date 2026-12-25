/** @jsxImportSource @emotion/react */
import { HeatmapChart } from '@/components/chartjs/components';
import type { HeatmapChartProps } from '@/components/chartjs/components/heatmap-chart/HeatmapChart.types';

const mockData: HeatmapChartProps = {
  xLabels: ['Mon', 'Tue'],
  yLabels: ['AM', 'PM'],
  data: [
    { x: 'Mon', y: 'AM', v: 10 },
    { x: 'Tue', y: 'AM', v: 20 },
    { x: 'Mon', y: 'PM', v: 30 },
    { x: 'Tue', y: 'PM', v: 40, color: '#2563eb' },
  ],
};
const getChart = () => cy.get('[data-testid="heatmap-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('HeatmapChart — Accessibility', () => {
  it('renders the chart', () => {
    cy.customMount(<HeatmapChart {...mockData} />);
    getChart().should('be.visible');
    getCanvas().should('be.visible');
  });
  it('supports a custom test id', () => {
    cy.customMount(<HeatmapChart {...mockData} testId="custom-heatmap" />);
    cy.get('[data-testid="custom-heatmap"]').should('be.visible');
  });
  it('uses the default effect', () => {
    cy.customMount(<HeatmapChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('supports an explicit effect', () => {
    cy.customMount(<HeatmapChart {...mockData} effect="bounce" />);
    getChart().should('have.attr', 'data-effect', 'bounce');
  });
  it('shows download by default', () => {
    cy.customMount(<HeatmapChart {...mockData} />);
    getChart().contains('Download').should('exist');
  });
  it('hides download when disabled', () => {
    cy.customMount(<HeatmapChart {...mockData} showDownload={false} />);
    getCanvas().should('exist');
    getChart().contains('Download').should('not.exist');
  });
});
