/** @jsxImportSource @emotion/react */
import { GanttChart } from '@/components/echarts/components';
import { useState } from 'react';

const data = [
  { label: 'Planning', start: '2026-01-01', end: '2026-01-12' },
  { label: 'Development', start: '2026-01-13', end: '2026-02-15' },
  { label: 'Testing', start: '2026-02-16', end: '2026-03-01' },
];
const getChart = () => cy.get('[data-testid="echarts-gantt-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('GanttChart — Interaction', () => {
  it('supports repeated pointer clicks', () => {
    cy.customMount(<GanttChart data={data} />);
    getCanvas().click('center', { force: true });
    getCanvas().click('center', { force: true });
    getCanvas().should('exist');
  });
  it('supports crosshair pointer movement', () => {
    cy.customMount(<GanttChart data={data} options={{ crosshair: true }} />);
    getCanvas().trigger('mousemove', { clientX: 150, clientY: 100, force: true });
    getCanvas().trigger('mouseout', { force: true });
    getCanvas().should('exist');
  });
  it('supports pointer movement with crosshair disabled', () => {
    cy.customMount(<GanttChart data={data} options={{ crosshair: false }} />);
    getCanvas().trigger('mousemove', { clientX: 150, clientY: 100, force: true });
    getCanvas().should('exist');
  });
  it('updates the effect and timeline', () => {
    const Example = () => {
      const [updated, setUpdated] = useState(false);
      return (
        <>
          <button onClick={() => setUpdated(true)}>Update timeline</button>
          <GanttChart
            data={data}
            effect={updated ? 'bounce' : 'none'}
            options={{ timeUnit: updated ? 'month' : 'day' }}
          />
        </>
      );
    };
    cy.customMount(<Example />);
    getCanvas().should('exist');
    cy.contains('button', 'Update timeline').click();
    getChart().should('have.attr', 'data-effect', 'bounce');
    getCanvas().should('exist');
  });
  it('unmounts and remounts the chart', () => {
    const Example = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button onClick={() => setVisible((value) => !value)}>Toggle chart</button>
          {visible && <GanttChart data={data} />}
        </>
      );
    };
    cy.customMount(<Example />);
    getCanvas().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getCanvas().should('exist');
  });
});
