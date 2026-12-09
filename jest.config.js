/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Global 30s per-test budget (Jest default is 5s). This machine runs multiple
  // agents concurrently, so suites that are fast in isolation (anything touching
  // better-sqlite3 or the zkp roundtrip) can exceed 5s wall time under load and
  // flake. 30s still catches genuine hangs without false reds.
  testTimeout: 30000,
  // Kills the undici keep-alive socket that kept isolated ZKP runs alive
  // after completion (root-caused 2026-12-08; see tests/globalTeardown.js).
  globalTeardown: '<rootDir>/tests/globalTeardown.js',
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
