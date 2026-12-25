/** @jsxImportSource @emotion/react */
import { useState } from 'react';
import GaugeMeter from '@/components/chartjs/components/gauge-meter/GaugeMeter';

const mockData = { labels: ['Low', 'Medium', 'High'], data: [30, 40, 30] };
const getChart = () => cy.get('[data-testid="gauge-meter-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('GaugeMeter — Interaction', () => {
  it('handles repeated clicks', () => {
    cy.customMount(<GaugeMeter {...mockData} value={60} />);
    getCanvas().click('center', { force: true });
    getCanvas().click('top', { force: true });
    getCanvas().should('exist');
  });
  it('handles pointer movement', () => {
    cy.customMount(<GaugeMeter {...mockData} value={60} />);
    getCanvas().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getCanvas().trigger('mouseout', { force: true });
    getCanvas().should('exist');
  });
  it('updates the value and effect', () => {
    const Harness = () => {
      const [updated, setUpdated] = useState(false);
      return (
        <>
          <button onClick={() => setUpdated(true)}>Update gauge</button>
          <GaugeMeter
            {...mockData}
            value={updated ? 80 : 20}
            effect={updated ? 'bounce' : 'none'}
          />
        </>
      );
    };
    cy.customMount(<Harness />);
    getCanvas().should('exist');
    cy.contains('button', 'Update gauge').click();
    getChart().should('have.attr', 'data-effect', 'bounce');
    getCanvas().should('exist');
    getChart().contains('80').should('exist');
  });
  it('unmounts and remounts the gauge', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button onClick={() => setVisible((current) => !current)}>Toggle gauge</button>
          {visible && <GaugeMeter {...mockData} />}
        </>
      );
    };
    cy.customMount(<Harness />);
    getCanvas().should('exist');
    cy.contains('button', 'Toggle gauge').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle gauge').click();
    getCanvas().should('exist');
  });
});
