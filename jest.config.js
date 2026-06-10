/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Mirror the `@/*` TypeScript path alias for Jest's resolver.
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
};
