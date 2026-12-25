/** @jsxImportSource @emotion/react */
import BaseSunburstChart from '@/components/echarts/components/sunburst-chart/base/BaseSunburstChart';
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

describe('ECharts SunburstChart — integration', () => {
  const effects = [
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const;
  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<SunburstChart {...mockData} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });
  it('renders direct series', () => {
    cy.customMount(<SunburstChart series={series} />);
    getRenderedChart().should('exist');
  });
  it('renders datasets alias', () => {
    cy.customMount(<SunburstChart data={{ datasets: series }} />);
    getRenderedChart().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<SunburstChart data={{ series: [] }} />);
    getChart().should('exist');
  });
  it('renders a single node', () => {
    cy.customMount(<SunburstChart series={[{ data: [{ name: 'Single', value: 10 }] }]} />);
    getRenderedChart().should('exist');
  });
  it('applies custom colors and styles', () => {
    cy.customMount(
      <SunburstChart
        {...mockData}
        colors={{
          series: ['#336699', '#993366'],
          label: '#ffffff',
          border: '#222222',
          tooltipBackground: '#222222',
          tooltipText: '#ffffff',
          tooltipBorder: '#333333',
        }}
        customStyles={{ wrapper: { padding: 20 }, chart: { opacity: 0.9 } }}
        rendererCustomStyles={{ container: { marginTop: 12 }, chart: { minHeight: 200 } }}
        className="custom-sunburst"
      />,
    );
    getChart().should('have.class', 'custom-sunburst').and('have.css', 'padding-top', '20px');
    getChart().should('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });
  it('handles empty palette', () => {
    cy.customMount(<SunburstChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });
  it('renders custom node styles', () => {
    cy.customMount(
      <SunburstChart
        series={[
          {
            color: '#336699',
            data: [
              {
                name: 'Styled',
                value: 20,
                color: '#884422',
                itemStyle: {
                  borderColor: '#ffffff',
                  borderWidth: 2,
                  borderRadius: 4,
                  opacity: 0.8,
                },
              },
            ],
          },
        ]}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('supports custom options and disabled animation', () => {
    cy.customMount(
      <SunburstChart
        {...mockData}
        options={{
          animation: false,
          height: 400,
          showLabels: false,
          boldLabels: true,
          labelRotate: 'radial',
          labelPosition: 'outside',
          radius: ['20%', '90%'],
          sort: 'asc',
          nodeClick: false,
          emphasisFocus: 'ancestor',
          valueSuffix: '%',
          isBoxVisible: true,
          chartBackground: '#ffffff',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('supports alternate label and navigation options', () => {
    cy.customMount(
      <SunburstChart
        {...mockData}
        options={{
          showLabels: true,
          labelRotate: 'tangential',
          labelPosition: 'inside',
          sort: null,
          nodeClick: 'rootToNode',
          emphasisFocus: 'descendant',
        }}
        chartId="custom-sunburst-chart"
        downloadPlacement="top-right"
      />,
    );
    getRenderedChart().should('exist');
  });
  it('renders base with default parameters', () => {
    cy.customMount(<BaseSunburstChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });
  it('renders base with explicit parameters', () => {
    cy.customMount(
      <BaseSunburstChart
        {...mockData}
        effect="bounce"
        chartId="base-sunburst"
        showDownload={false}
        rendererCustomStyles={{ chart: { opacity: 0.9 } }}
        customStyles={{ chart: { minHeight: 200 } }}
      />,
    );
    getChart().should('have.attr', 'data-effect', 'bounce');
    getRenderedChart().should('exist');
  });
});
