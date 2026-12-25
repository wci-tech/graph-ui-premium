/** @jsxImportSource @emotion/react */
import { ScatterLineChart } from '@/components/echarts/components';
import type { ScatterLineChartProps } from '@/components/echarts/components/scatter-line-chart/ScatterLineChart.types';
import { useState } from 'react';

const data: ScatterLineChartProps['data'] = {
  series: [
    {
      label: 'Series A',
      data: [
        [1, 12],
        [2, 20],
        [3, 15],
      ],
    },
  ],
};
const getChart = () => cy.get('[data-testid="echarts-scatter-line-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('ScatterLineChart — interaction', () => {
  it('handles repeated clicks', () => {
    cy.customMount(<ScatterLineChart data={data} />);
    getCanvas().click('center', { force: true }).click('center', { force: true });
    getChart().should('exist');
  });

  it('handles crosshair pointer movement', () => {
    cy.customMount(<ScatterLineChart data={data} options={{ crosshair: true }} />);
    getCanvas().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getCanvas().trigger('mouseout', { force: true });
    getChart().should('exist');
  });

  it('handles appearance and effect updates', () => {
    const Harness = () => {
      const [updated, setUpdated] = useState(false);
      return (
        <>
          <button onClick={() => setUpdated(true)}>Update chart</button>
          <ScatterLineChart
            data={data}
            appearance={updated ? 'basic' : 'smooth'}
            effect={updated ? 'bounce' : 'none'}
            options={{ crosshair: updated }}
          />
        </>
      );
    };
    cy.customMount(<Harness />);
    cy.contains('button', 'Update chart').click();
    getChart()
      .should('have.attr', 'data-appearance', 'basic')
      .and('have.attr', 'data-effect', 'bounce');
    getCanvas().should('exist');
  });

  it('unmounts and remounts the chart', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button onClick={() => setVisible((value) => !value)}>Toggle chart</button>
          {visible && <ScatterLineChart data={data} />}
        </>
      );
    };
    cy.customMount(<Harness />);
    getCanvas().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getCanvas().should('exist');
  });
});
