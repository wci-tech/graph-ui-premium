/** @jsxImportSource @emotion/react */
import { RadarChart } from '@/components/echarts/components';

const mockData = {
  data: {
    labels: ['Speed', 'Power', 'Accuracy'],
    series: [
      { label: 'Team A', data: [70, 85, 90] },
      { label: 'Team B', data: [60, 75, 80] },
    ],
  },
};
const getRadarChart = () => cy.get('[data-testid="echarts-radar-chart-test-id"]');
const getRenderedChart = () => getRadarChart().find('canvas, svg').filter('canvas, svg').first();

describe('RadarChart — a11y', () => {
  it('renders the chart', () => {
    cy.customMount(<RadarChart {...mockData} />);
    getRadarChart().should('be.visible');
    getRenderedChart().should('exist');
  });
  it('supports a custom test ID', () => {
    cy.customMount(<RadarChart {...mockData} testId="custom-radar" />);
    cy.get('[data-testid="custom-radar"]').should('exist');
  });
  it('uses the default effect', () => {
    cy.customMount(<RadarChart {...mockData} />);
    getRadarChart().should('have.attr', 'data-effect', 'none');
  });
  it('supports explicit effect', () => {
    cy.customMount(<RadarChart {...mockData} effect="bounce" />);
    getRadarChart().should('have.attr', 'data-effect', 'bounce');
  });
  it('shows download by default', () => {
    cy.customMount(<RadarChart {...mockData} />);
    getRadarChart().contains('Download').should('exist');
  });
  it('hides download when disabled', () => {
    cy.customMount(<RadarChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    getRadarChart().contains('Download').should('not.exist');
  });
});
