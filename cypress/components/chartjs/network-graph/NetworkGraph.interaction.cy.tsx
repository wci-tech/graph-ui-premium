/** @jsxImportSource @emotion/react */
import { useState } from 'react';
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

describe('chartjs NetworkGraph — interaction', () => {
  it('handles crosshair movement', () => {
    cy.customMount(<NetworkGraph data={data} options={{ crosshair: true }} />);
    getSurface().trigger('mousemove', { force: true });
    getSurface().trigger('mouseout', { force: true });
    getSurface().should('exist');
  });
  it('handles movement with crosshair disabled', () => {
    cy.customMount(<NetworkGraph data={data} options={{ crosshair: false }} />);
    getSurface().trigger('mousemove', { force: true });
    getSurface().trigger('mouseout', { force: true });
    getSurface().should('exist');
  });
  it('handles chart clicks', () => {
    cy.customMount(<NetworkGraph data={data} effect="bounce" />);
    getSurface().click('center', { force: true });
    getSurface().should('exist');
  });
  it('updates effect and remounts', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      const [active, setActive] = useState(false);
      return (
        <>
          <button onClick={() => setVisible(!visible)}>Toggle graph</button>
          <button onClick={() => setActive(!active)}>Change effect</button>
          {visible && (
            <NetworkGraph
              data={data}
              effect={active ? 'bounce' : 'none'}
              options={{ crosshair: active }}
            />
          )}
        </>
      );
    };
    cy.customMount(<Harness />);
    getSurface().should('exist');
    cy.contains('button', 'Change effect').click();
    getGraph().should('have.attr', 'data-effect', 'bounce');
    cy.contains('button', 'Toggle graph').click();
    getGraph().should('not.exist');
    cy.contains('button', 'Toggle graph').click();
    getSurface().should('exist');
  });
});
