/** @jsxImportSource @emotion/react */
import { SunburstChart } from '@/components/echarts/components/sunburst-chart';

const series = [
  {
    name: 'Revenue',
    data: [
      {
        name: 'Products',
        children: [
          { name: 'Hardware', value: 40 },
          { name: 'Software', value: 30 },
        ],
      },
      { name: 'Services', value: 30 },
    ],
  },
];
const mockData = { data: { series } };
const getChart = () => cy.get('[data-testid="echarts-sunburst-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

describe('ECharts SunburstChart — a11y', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<SunburstChart {...mockData} />);
    getChart().should('be.visible');
    getRenderedChart().should('exist');
  });
  it('applies custom testId', () => {
    cy.customMount(<SunburstChart {...mockData} testId="custom-sunburst" />);
    cy.get('[data-testid="custom-sunburst"]').find('canvas, svg').should('exist');
  });
  it('exposes default effect', () => {
    cy.customMount(<SunburstChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('shows download by default', () => {
    cy.customMount(<SunburstChart {...mockData} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('be.visible');
  });
  it('hides download when disabled', () => {
    cy.customMount(<SunburstChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
