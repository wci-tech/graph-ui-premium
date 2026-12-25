/** @jsxImportSource @emotion/react */
import NetworkGraph from '@/components/echarts/components/network-graph/NetworkGraph';
const data = {
  series: [
    {
      label: 'Network',
      nodes: [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta', symbolSize: 12, color: '#2563eb' },
      ],
      links: [{ source: 'a', target: 'b', value: 2, color: '#64748b' }],
    },
  ],
};
const getGraph = () => cy.get('[data-testid="echarts-network-graph-test-id"]');
const getSurface = () => getGraph().find('canvas, svg').first();

describe('echarts NetworkGraph — a11y', () => {
  it('renders visible graph', () => {
    cy.customMount(<NetworkGraph data={data} />);
    getGraph().should('be.visible');
    getSurface().should('exist');
  });
  it('supports custom test ID', () => {
    cy.customMount(<NetworkGraph data={data} testId="custom-network" />);
    cy.get('[data-testid=custom-network]').should('be.visible');
  });
  it('uses default effect', () => {
    cy.customMount(<NetworkGraph data={data} />);
    getGraph().should('have.attr', 'data-effect', 'none');
  });
  it('shows download by default', () => {
    cy.customMount(<NetworkGraph data={data} />);
    cy.contains('Download').should('be.visible');
  });
  it('hides download', () => {
    cy.customMount(<NetworkGraph data={data} showDownload={false} />);
    getSurface().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
