/** @jsxImportSource @emotion/react */
import { GanttChart } from '@/components/echarts/components';

const data = [
  { label: 'Planning', start: '2026-01-01', end: '2026-01-12' },
  { label: 'Development', start: '2026-01-13', end: '2026-02-15' },
  { label: 'Testing', start: '2026-02-16', end: '2026-03-01' },
];
const getChart = () => cy.get('[data-testid="echarts-gantt-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('GanttChart — Accessibility', () => {
  it('renders the chart', () => {
    cy.customMount(<GanttChart data={data} />);
    getChart().should('be.visible');
    getCanvas().should('be.visible');
  });
  it('supports a custom test ID', () => {
    cy.customMount(<GanttChart data={data} testId="custom-gantt" />);
    cy.get('[data-testid="custom-gantt"]').should('be.visible');
  });
  it('uses the default effect', () => {
    cy.customMount(<GanttChart data={data} />);
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('supports an explicit effect', () => {
    cy.customMount(<GanttChart data={data} effect="bounce" />);
    getChart().should('have.attr', 'data-effect', 'bounce');
  });
  it('shows download by default', () => {
    cy.customMount(<GanttChart data={data} />);
    getChart().contains('Download').should('exist');
  });
  it('hides download when disabled', () => {
    cy.customMount(<GanttChart data={data} showDownload={false} />);
    getChart().contains('Download').should('not.exist');
  });
});
