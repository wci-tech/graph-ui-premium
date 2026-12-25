import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import istanbulCoverage from 'istanbul-lib-coverage';

const { createCoverageMap } = istanbulCoverage;

const rootDir = process.cwd();
const coverageDir = path.join(rootDir, 'coverage');
const vitestCoveragePath = path.join(coverageDir, 'vitest', 'coverage-final.json');
const cypressCoveragePath = path.join(coverageDir, 'cypress', 'coverage-final.json');
const mergeTempDir = path.join(coverageDir, '.merge-temp');
const combinedDir = path.join(coverageDir, 'combined');
const mergedCoveragePath = path.join(mergeTempDir, 'coverage.json');
const nycCliPath = path.join(rootDir, 'node_modules', 'nyc', 'bin', 'nyc.js');

/**
 * Ensure a required file exists before using it.
 */
const assertFileExists = (filePath, sourceName) => {
  if (!existsSync(filePath)) {
    throw new Error(`[Coverage Error]: ${sourceName} was not found:\n${filePath}`);
  }
};

/**
 * Read an Istanbul coverage JSON file.
 */
const readCoverageFile = (filePath) => {
  const coverage = JSON.parse(readFileSync(filePath, 'utf8'));

  if (!coverage || typeof coverage !== 'object' || Array.isArray(coverage)) {
    throw new Error(`[Coverage Error]: Invalid coverage data:\n${filePath}`);
  }

  return coverage;
};

/**
 * Normalize source paths so Vitest and Cypress use
 * the same absolute path for matching source files.
 */
const normalizeFilePath = (filePath) => {
  let normalizedPath = filePath;

  if (normalizedPath.startsWith('file://')) {
    normalizedPath = fileURLToPath(normalizedPath);
  }

  normalizedPath = normalizedPath.replace(/\\/g, '/');

  const srcMarker = '/src/';
  const srcIndex = normalizedPath.toLowerCase().lastIndexOf(srcMarker);

  if (srcIndex !== -1) {
    normalizedPath = path.join(rootDir, normalizedPath.slice(srcIndex + 1));
  } else if (normalizedPath.toLowerCase().startsWith('src/')) {
    normalizedPath = path.join(rootDir, normalizedPath);
  } else if (!path.isAbsolute(normalizedPath)) {
    normalizedPath = path.resolve(rootDir, normalizedPath);
  }

  normalizedPath = path.normalize(normalizedPath);

  if (process.platform === 'win32' && /^[a-z]:/i.test(normalizedPath)) {
    normalizedPath = normalizedPath[0].toUpperCase() + normalizedPath.slice(1);
  }

  return normalizedPath;
};

/**
 * Normalize every coverage record and merge duplicate
 * paths belonging to the same source file.
 */
const normalizeCoverage = (coverage, sourceName) => {
  const normalizedMap = createCoverageMap({});

  for (const [originalFilePath, fileCoverage] of Object.entries(coverage)) {
    const normalizedPath = normalizeFilePath(originalFilePath);

    normalizedMap.merge({
      [normalizedPath]: {
        ...fileCoverage,
        path: normalizedPath,
      },
    });
  }

  console.log(
    `${sourceName}: ${Object.keys(coverage).length} records -> ${normalizedMap.files().length} normalized files`,
  );

  return normalizedMap;
};

/**
 * Print coverage source information.
 *
 * Overlapping files are optional because Vitest covers
 * .ts files and Cypress primarily covers .tsx files.
 */
const printCoverageInformation = (vitestMap, cypressMap) => {
  const vitestFiles = new Set(vitestMap.files());
  const cypressFiles = new Set(cypressMap.files());
  const overlappingFiles = [...cypressFiles].filter((filePath) => vitestFiles.has(filePath));
  const uniqueFiles = new Set([...vitestFiles, ...cypressFiles]);

  console.log('');
  console.log(`Vitest source files: ${vitestFiles.size}`);
  console.log(`Cypress source files: ${cypressFiles.size}`);
  console.log(`Overlapping source files: ${overlappingFiles.length}`);
  console.log(`Expected combined source files: ${uniqueFiles.size}`);

  return uniqueFiles.size;
};

/**
 * Validate required coverage input files.
 */
assertFileExists(vitestCoveragePath, 'Vitest coverage');
assertFileExists(cypressCoveragePath, 'Cypress coverage');
assertFileExists(nycCliPath, 'NYC CLI');

console.log('\nReading Vitest coverage...');
const vitestRawCoverage = readCoverageFile(vitestCoveragePath);

console.log('Reading Cypress coverage...');
const cypressRawCoverage = readCoverageFile(cypressCoveragePath);

console.log('\nNormalizing coverage paths...');
const vitestCoverage = normalizeCoverage(vitestRawCoverage, 'Vitest');
const cypressCoverage = normalizeCoverage(cypressRawCoverage, 'Cypress');

if (!vitestCoverage.files().length || !cypressCoverage.files().length) {
  throw new Error('[Coverage Error]: Both Vitest and Cypress must contain coverage records.');
}

const expectedFileCount = printCoverageInformation(vitestCoverage, cypressCoverage);

/**
 * Merge Vitest and Cypress coverage into one
 * Istanbul coverage map.
 */
console.log('\nMerging Vitest and Cypress coverage...');

const combinedCoverageMap = createCoverageMap(vitestCoverage.toJSON());
combinedCoverageMap.merge(cypressCoverage);

if (combinedCoverageMap.files().length !== expectedFileCount) {
  throw new Error('[Coverage Error]: Combined source file count does not match.');
}

/**
 * Recreate only the combined coverage directories.
 *
 * Preserve the original Vitest and Cypress reports.
 */
rmSync(mergeTempDir, { recursive: true, force: true });
rmSync(combinedDir, { recursive: true, force: true });
mkdirSync(mergeTempDir, { recursive: true });
mkdirSync(combinedDir, { recursive: true });

/**
 * Write merged coverage data to NYC's temporary directory.
 */
writeFileSync(mergedCoveragePath, JSON.stringify(combinedCoverageMap.toJSON()), 'utf8');

console.log(`Merged ${combinedCoverageMap.files().length} unique source files.`);

/**
 * Generate the final combined coverage table and reports.
 *
 * NYC runs through Node to avoid Windows spawn errors.
 */
console.log('\nGenerating combined coverage report...\n');

execFileSync(
  process.execPath,
  [
    nycCliPath,
    'report',
    '--temp-dir',
    mergeTempDir,
    '--report-dir',
    combinedDir,
    '--reporter=text',
    '--reporter=html',
    '--reporter=json',
    '--reporter=json-summary',
    '--reporter=lcov',
  ],
  {
    cwd: rootDir,
    stdio: 'inherit',
  },
);

console.log('\nCombined coverage created successfully.\n');
console.log(`HTML: ${path.join(combinedDir, 'index.html')}`);
console.log(`JSON: ${path.join(combinedDir, 'coverage-final.json')}`);
console.log(`Summary: ${path.join(combinedDir, 'coverage-summary.json')}`);
console.log(`LCOV: ${path.join(combinedDir, 'lcov.info')}`);
