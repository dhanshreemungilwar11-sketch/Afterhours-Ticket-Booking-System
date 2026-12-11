module.exports = {
  testEnvironment: 'node',
  globalSetup: './tests/helpers/globalSetup.ts',
  setupFilesAfterEnv: ['./tests/helpers/setup.ts'],
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  testTimeout: 20000,
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/types/**'],
  coverageReporters: ['text', 'text-summary', 'html'],
};
