import { useState } from 'react';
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

const Harness = () => {
  const [visible, setVisible] = useState(true);
  const [updated, setUpdated] = useState(false);
  return (
    <>
      <button onClick={() => setVisible((value) => !value)}>Toggle chart</button>
      <button onClick={() => setUpdated(true)}>Update chart</button>
      {visible && (
        <TreemapChart
          data={
            updated ? { series: [{ label: 'Revenue', data: [{ name: 'A', value: 10 }] }] } : data
          }
          effect={updated ? 'bounce' : 'none'}
        />
      )}
    </>
  );
};

describe('ECharts TreemapChart — Interaction', () => {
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
