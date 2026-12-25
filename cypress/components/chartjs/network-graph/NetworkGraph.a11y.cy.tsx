/** @jsxImportSource @emotion/react */
import NetworkGraph from '@/components/chartjs/components/network-graph/NetworkGraph';
const data = {
  label: 'Network',
  nodes: [
    { id: 'a', label: 'Alpha' },
    { id: 'b', label: 'Beta', size: 12, color: '#2563eb' },
  ],
  edges: [{ from: 'a', to: 'b', color: '#64748b' }],
};
const getGraph = () => cy.get('[data-testid="network-graph-test-id"]');
const getSurface = () => getGraph().find('canvas').first();

describe('chartjs NetworkGraph — a11y', () => {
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
