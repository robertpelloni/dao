/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Global 30s per-test budget (Jest default is 5s). This machine runs multiple
  // agents concurrently, so suites that are fast in isolation (anything touching
  // better-sqlite3 or the zkp roundtrip) can exceed 5s wall time under load and
  // flake. 30s still catches genuine hangs without false reds.
  testTimeout: 30000,
  testPathIgnorePatterns: ['/node_modules/', '/frontend/', '/dist/', '/archive/'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        useESM: true,
      },
    ],
  },
  extensionsToTreatAsEsm: ['.ts'],
};
