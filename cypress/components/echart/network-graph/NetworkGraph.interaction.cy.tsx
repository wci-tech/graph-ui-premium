/** @jsxImportSource @emotion/react */
import { useState } from 'react';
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

describe('echarts NetworkGraph — interaction', () => {
  it('handles crosshair movement', () => {
    cy.customMount(<NetworkGraph data={data} options={{ crosshair: true }} />);
    getSurface().trigger('pointermove', { clientX: 120, clientY: 100, force: true });
    getGraph().trigger('pointerleave', { force: true });
    getSurface().trigger('pointermove', { clientX: 130, clientY: 110, force: true });
    getGraph().trigger('pointercancel', { force: true });
    getGraph().trigger('pointermove', { force: true });
    getSurface().should('exist');
  });
  it('handles movement with crosshair disabled', () => {
    cy.customMount(<NetworkGraph data={data} options={{ crosshair: false }} />);
    getSurface().trigger('pointermove', { clientX: 120, clientY: 100, force: true });
    getGraph().trigger('pointerleave', { force: true });
    getSurface().trigger('pointermove', { clientX: 130, clientY: 110, force: true });
    getGraph().trigger('pointercancel', { force: true });
    getGraph().trigger('pointermove', { force: true });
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
