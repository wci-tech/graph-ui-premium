import { spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const coverageDir = path.join(rootDir, 'coverage');
const nycOutputDir = path.join(rootDir, '.nyc_output');
const vitestCoveragePath = path.join(coverageDir, 'vitest', 'coverage-final.json');
const cypressCoveragePath = path.join(coverageDir, 'cypress', 'coverage-final.json');
const yarnExecutable = process.platform === 'win32' ? 'yarn.cmd' : 'yarn';

/**
 * Execute a coverage command with the combined coverage flag.
 */
const runCommand = (name, args) => {
  console.log('');
  console.log('============================================================');
  console.log(name);
  console.log('============================================================');
  console.log('');

  const result = spawnSync(yarnExecutable, args, {
    cwd: rootDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      COMBINED_COVERAGE: 'true',
    },
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`[Coverage Error]: ${name} failed with exit code ${result.status}.`);
  }
};

/**
 * Ensure each test runner generated its coverage JSON.
 */
const assertCoverageFile = (filePath, runner) => {
  if (!existsSync(filePath)) {
    throw new Error(`[Coverage Error]: ${runner} did not generate:\n${filePath}`);
  }
};

console.log('\nStarting complete coverage pipeline...\n');

/**
 * Remove previous reports before a fresh combined run.
 */
rmSync(coverageDir, { recursive: true, force: true });
rmSync(nycOutputDir, { recursive: true, force: true });

/**
 * 1. Run Vitest and save its coverage without printing
 * the standalone coverage table.
 */
runCommand('1/3 Running Vitest coverage', ['coverage:vitest']);
assertCoverageFile(vitestCoveragePath, 'Vitest');

/**
 * 2. Run Cypress and save its coverage without printing
 * the standalone coverage table from our NYC command.
 */
runCommand('2/3 Running Cypress component coverage', ['coverage:cypress']);
assertCoverageFile(cypressCoveragePath, 'Cypress');

/**
 * 3. Merge both coverage reports and print only
 * the final combined coverage table.
 */
runCommand('3/3 Merging Vitest + Cypress coverage', ['coverage:merge']);

console.log('');
console.log('============================================================');
console.log('Combined coverage pipeline completed successfully.');
console.log('============================================================');
console.log('');
console.log(`Report: ${path.join(coverageDir, 'combined', 'index.html')}`);
