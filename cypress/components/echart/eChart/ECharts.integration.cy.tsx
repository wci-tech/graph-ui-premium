/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';

import { ECharts } from '@/components/echarts/ECharts';
import { DOWNLOAD_ITEMS } from '@/components/echarts/utils/ECharts.constants';

const mockOptions = {
  xAxis: {
    type: 'category' as const,
    data: ['Jan', 'Feb', 'Mar'],
  },
  yAxis: {
    type: 'value' as const,
  },
  series: [
    {
      type: 'bar' as const,
      data: [12, 24, 18],
    },
  ],
};

const getCanvas = () => cy.get('canvas').first();

const getDownload = () => cy.get('[role="button"][aria-label="Download chart"]');

const openDownloadMenu = () =>
  cy
    .get('[data-testid="chart-download-popover"]')
    .find('[role="button"][aria-label="Download chart"]')
    .click();

describe('ECharts — Integration', () => {
  it('renders chart with default props', () => {
    cy.customMount(<ECharts options={mockOptions} />);

    getCanvas().should('be.visible');
    getDownload().should('be.visible').and('contain.text', 'Download');
  });

  it('renders chart with custom height', () => {
    cy.customMount(
      <ECharts
        options={{
          ...mockOptions,
          height: 400,
        }}
      />,
    );

    getCanvas().should('be.visible');
  });

  it('renders chart with custom chart ID', () => {
    cy.customMount(<ECharts options={mockOptions} chartId="custom-echarts" />);

    getCanvas().should('be.visible');
  });

  it('renders download by default', () => {
    cy.customMount(<ECharts options={mockOptions} />);

    getDownload().should('be.visible');
  });

  it('hides download when disabled', () => {
    cy.customMount(<ECharts options={mockOptions} showDownload={false} />);

    getDownload().should('not.exist');
    getCanvas().should('be.visible');
  });

  it('renders custom download text', () => {
    cy.customMount(<ECharts options={mockOptions} downloadText="Export chart" />);

    getDownload().should('contain.text', 'Export chart');
  });

  it('renders custom aria label', () => {
    cy.customMount(<ECharts options={mockOptions} ariaLable="Export sales report" />);

    cy.get('[role="button"][aria-label="Export sales report"]').should('be.visible');
  });

  it('uses fallback text and aria label for empty strings', () => {
    cy.customMount(<ECharts options={mockOptions} ariaLable="" downloadText="" />);

    getDownload().should('contain.text', 'Download');
  });

  it('renders top-right download placement', () => {
    cy.customMount(<ECharts options={mockOptions} downloadPlacement="top-right" />);

    getDownload().should('be.visible');
    getCanvas().should('exist');
  });

  it('renders top-left download placement', () => {
    cy.customMount(<ECharts options={mockOptions} downloadPlacement="top-left" />);

    getDownload().should('be.visible');
    getCanvas().should('exist');
  });

  it('renders bottom-right download placement', () => {
    cy.customMount(<ECharts options={mockOptions} downloadPlacement="bottom-right" />);

    getDownload().should('be.visible');
    getCanvas().should('exist');
  });

  it('renders bottom-left download placement', () => {
    cy.customMount(<ECharts options={mockOptions} downloadPlacement="bottom-left" />);

    getDownload().should('be.visible');
    getCanvas().should('exist');
  });

  it('applies custom renderer styles', () => {
    cy.customMount(
      <ECharts
        options={mockOptions}
        customStyles={{
          container: css`
            padding: 20px;
          `,
          downloadWrapper: css`
            margin-bottom: 10px;
          `,
          downloadTrigger: css`
            cursor: pointer;
          `,
          downloadMenu: css`
            min-width: 150px;
          `,
          downloadLabel: css`
            color: rgb(255, 0, 0);
          `,
          downloadIcon: css`
            opacity: 0.8;
          `,
          chartWrapper: css`
            padding: 12px;
          `,
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );

    getDownload().should('have.css', 'color', 'rgb(255, 0, 0)');

    cy.get('[_echarts_instance_]').should('have.css', 'opacity', '0.9');

    getCanvas().should('exist');
  });

  it('opens download menu', () => {
    cy.customMount(<ECharts options={mockOptions} />);

    getCanvas().should('exist');
    openDownloadMenu();

    DOWNLOAD_ITEMS.forEach((item) => {
      cy.contains(item.label).should('be.visible');
    });
  });

  it('downloads chart as PNG', () => {
    cy.customMount(<ECharts options={mockOptions} />);

    getCanvas().should('exist');

    cy.window().then((win) => {
      cy.stub(win.HTMLAnchorElement.prototype, 'click').as('downloadClick');
    });

    openDownloadMenu();

    cy.contains(/PNG/i).should('be.visible').click();

    cy.get('@downloadClick').should('have.been.called');
  });

  it('downloads chart as JPG', () => {
    cy.customMount(<ECharts options={mockOptions} />);

    getCanvas().should('exist');

    cy.window().then((win) => {
      cy.stub(win.HTMLAnchorElement.prototype, 'click').as('downloadClick');
    });

    openDownloadMenu();

    cy.contains(/JPG|JPEG/i)
      .should('be.visible')
      .click();

    cy.get('@downloadClick').should('have.been.called');
  });

  it('downloads chart as SVG', () => {
    cy.customMount(<ECharts options={mockOptions} />);

    getCanvas().should('exist');

    cy.window().then((win) => {
      cy.stub(win.HTMLAnchorElement.prototype, 'click').as('downloadClick');
    });

    openDownloadMenu();

    cy.contains(/SVG/i).should('be.visible').click();

    cy.get('@downloadClick').should('have.been.called');
  });
});
