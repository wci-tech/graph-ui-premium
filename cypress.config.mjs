import { createRequire } from 'node:module';
import path from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'cypress';
import { defineConfig as defineViteConfig } from 'vite';
import istanbul from 'vite-plugin-istanbul';

const require = createRequire(import.meta.url);
const registerCodeCoverageTasks = require('@cypress/code-coverage/task');

const isCoverageEnabled = process.env.CYPRESS_COVERAGE === 'true';

export default defineConfig({
  component: {
    specPattern: 'cypress/components/**/*.cy.{ts,tsx}',

    devServer: {
      framework: 'react',
      bundler: 'vite',

      viteConfig: defineViteConfig({
        plugins: [
          react(),

          ...(isCoverageEnabled
            ? [
                istanbul({
                  include: ['src/**/*.tsx'],

                  exclude: [
                    'node_modules/**',
                    'cypress/**',
                    'test/**',
                    'coverage/**',
                    'src/**/*.d.ts',
                    'src/**/*.cy.ts',
                    'src/**/*.cy.tsx',
                    'src/**/*.stories.tsx',
                    'src/**/index.ts',
                    'src/**/index.tsx',
                    'src/**/*.types.ts',
                    'src/**/*.styles.ts',
                    'src/**/*.constants.ts',
                  ],

                  extension: ['.tsx'],
                  requireEnv: false,
                  cypress: true,
                }),
              ]
            : []),
        ],

        resolve: {
          alias: {
            '@': path.resolve(process.cwd(), './src'),
          },

          dedupe: ['react', 'react-dom', '@emotion/react', '@emotion/styled'],
        },

        optimizeDeps: {
          include: [
            'react',
            'react-dom',
            'react-dom/client',
            'react/jsx-runtime',
            'react/jsx-dev-runtime',
            '@emotion/react',
            '@emotion/react/jsx-runtime',
            '@emotion/react/jsx-dev-runtime',
            '@emotion/styled',
            '@cypress/react',
            '@wci-tech/core-ui-premium',
          ],
        },

        build: {
          sourcemap: isCoverageEnabled,
        },
      }),
    },

    setupNodeEvents(on, config) {
      if (isCoverageEnabled) {
        registerCodeCoverageTasks(on, config);
      }

      return config;
    },

    env: {
      coverage: isCoverageEnabled,
    },
  },
});
