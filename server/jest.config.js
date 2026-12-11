module.exports = {
  testEnvironment: 'node',
  globalSetup: './tests/helpers/globalSetup.js',
  setupFilesAfterEnv: ['./tests/helpers/setup.js'],
  testTimeout: 20000,
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  coverageReporters: ['text', 'text-summary', 'html'],
};
