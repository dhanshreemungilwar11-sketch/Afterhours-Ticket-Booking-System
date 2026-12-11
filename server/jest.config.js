module.exports = {
  testEnvironment: 'node',
  globalSetup: './tests/helpers/globalSetup.ts',
  setupFilesAfterEnv: ['./tests/helpers/setup.ts'],
  testMatch: ['<rootDir>/tests/**/*.test.[jt]s'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  testTimeout: 20000,
  collectCoverageFrom: ['src/**/*.[jt]s', '!src/server.[jt]s'],
  coverageReporters: ['text', 'text-summary', 'html'],
};
