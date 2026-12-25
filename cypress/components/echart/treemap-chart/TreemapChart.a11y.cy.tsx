import { TreemapChart } from '@/components/echarts/components/treemap-chart';

const data = {
  series: [
    {
      label: 'Revenue',
      data: [
        {
          name: 'A',
          value: 60,
          children: [
            { name: 'A1', value: 35 },
            { name: 'A2', value: 25 },
          ],
        },
        { name: 'B', value: 40 },
      ],
    },
  ],
};
const getChart = () => cy.get('[data-testid="echarts-treemap-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('ECharts TreemapChart — Accessibility', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<TreemapChart data={data} />);
    getChart().should('be.visible');
    getCanvas().should('exist');
  });
  it('applies custom testId', () => {
    cy.customMount(<TreemapChart data={data} testId="custom-treemap" />);
    cy.get('[data-testid="custom-treemap"]').should('be.visible');
  });
  it('exposes default effect', () => {
    cy.customMount(<TreemapChart data={data} />);
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('exposes explicit effect', () => {
    cy.customMount(<TreemapChart data={data} effect="bounce" />);
    getChart().should('have.attr', 'data-effect', 'bounce');
  });
  it('renders accessible download trigger', () => {
    cy.customMount(<TreemapChart data={data} />);
    cy.get('[data-testid="chart-download-popover"]')
      .find('[aria-label="Download chart"]')
      .should('be.visible');
  });
  it('hides download when disabled', () => {
    cy.customMount(<TreemapChart data={data} showDownload={false} />);
    getCanvas().should('exist');
    cy.get('[data-testid="chart-download-popover"]').should('not.exist');
  });
});
