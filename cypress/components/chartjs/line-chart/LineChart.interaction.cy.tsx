import { LineChart } from '@/components/chartjs/components';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { labels, data: series };
const getLineChart = () => cy.get('[data-testid="line-chart-test-id"]');
const getRenderedChart = () => getLineChart().find('canvas').first();

describe('ChartJS LineChart — Interaction', () => {
  it('keeps chart mounted after repeated clicks', () => {
    cy.customMount(<LineChart {...mockData} />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().click('topLeft', { force: true });
    getRenderedChart().should('exist');
  });

  it('keeps chart mounted during crosshair movement', () => {
    cy.customMount(<LineChart {...mockData} options={{ crosshair: true }} />);
    getRenderedChart().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getRenderedChart().should('exist');
  });

  it('keeps animated chart mounted after clicking', () => {
    cy.customMount(<LineChart {...mockData} appearance="dashed" effect="staggered-reveal" />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });

  it('opens download menu', () => {
    cy.customMount(<LineChart {...mockData} />);
    cy.contains('Download').parents('[tabindex="0"]').first().click({ force: true });
    cy.contains('PNG Image').should('be.visible');
    cy.contains('JPG Image').should('be.visible');
    cy.contains('SVG Image').should('be.visible');
    getRenderedChart().should('exist');
  });

  it('calls ChartJS onClick', () => {
    const onClick = cy.stub().as('onChartClick');
    cy.customMount(<LineChart {...mockData} options={{ onClick }} />);
    getRenderedChart().click('center', { force: true });
    cy.get('@onChartClick').should('have.been.called');
  });
});
