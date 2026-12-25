import { useState } from 'react';
import { TreemapChart } from '@/components/chartjs/components/treemap-chart';

const data = [
  { label: 'A', value: 60, group: 'Sales' },
  { label: 'B', value: 40, group: 'Sales' },
  { label: 'C', value: 20, color: '#2563eb' },
];
const getChart = () => cy.get('[data-testid="treemap-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

const Harness = () => {
  const [visible, setVisible] = useState(true);
  const [updated, setUpdated] = useState(false);
  return (
    <>
      <button onClick={() => setVisible((value) => !value)}>Toggle chart</button>
      <button onClick={() => setUpdated(true)}>Update chart</button>
      {visible && (
        <TreemapChart
          data={updated ? [{ label: 'A', value: 10 }] : data}
          effect={updated ? 'bounce' : 'none'}
        />
      )}
    </>
  );
};

describe('Chart.js TreemapChart — Interaction', () => {
  it('handles pointer movement and clicks', () => {
    cy.customMount(<TreemapChart data={data} />);
    getCanvas().trigger('mousemove', { clientX: 50, clientY: 50 });
    getCanvas().click(50, 50, { force: true });
    getCanvas().trigger('mouseout');
    getCanvas().should('exist');
  });
  it('updates data and effect', () => {
    cy.customMount(<Harness />);
    getCanvas().should('exist');
    cy.contains('button', 'Update chart').click();
    getChart().should('have.attr', 'data-effect', 'bounce');
    getCanvas().should('exist');
  });
  it('unmounts and remounts safely', () => {
    cy.customMount(<Harness />);
    getCanvas().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getCanvas().should('exist');
  });
});
