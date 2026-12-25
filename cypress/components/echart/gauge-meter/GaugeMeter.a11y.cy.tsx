/** @jsxImportSource @emotion/react */
import GaugeMeter from '@/components/echarts/components/gauge-meter/GaugeMeter';

const mockData = { labels: ['Low', 'Medium', 'High'], data: [30, 40, 30] };
const getChart = () => cy.get('[data-testid="echarts-gauge-meter-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('GaugeMeter — Accessibility', () => {
  it('renders the chart', () => {
    cy.customMount(<GaugeMeter {...mockData} />);
    getChart().should('be.visible');
    getCanvas().should('be.visible');
  });
  it('supports a custom test ID', () => {
    cy.customMount(<GaugeMeter {...mockData} testId="custom-gauge" />);
    cy.get('[data-testid="custom-gauge"]').should('be.visible');
  });
  it('uses the default effect', () => {
    cy.customMount(<GaugeMeter {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('supports an explicit effect', () => {
    cy.customMount(<GaugeMeter {...mockData} effect="bounce" />);
    getChart().should('have.attr', 'data-effect', 'bounce');
  });
  it('shows download by default', () => {
    cy.customMount(<GaugeMeter {...mockData} />);
    getChart().contains('Download').should('exist');
  });
  it('hides download when disabled', () => {
    cy.customMount(<GaugeMeter {...mockData} showDownload={false} />);
    getChart().contains('Download').should('not.exist');
  });
});
