/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo/android',
  // One line for each test: the CI counts the tests of the screens from them (docs/ci.md).
  verbose: true,
  // Each worker loads its own copy of React Native: one is enough and avoids running out of memory.
  maxWorkers: 1,
  // Inside the project, so the compiled files survive a cleanup of the temporary folder.
  cacheDirectory: '<rootDir>/node_modules/.cache/jest',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@features/(.*)$': '<rootDir>/features/$1',
    // The preset does not compile .mjs files: the tests use the CommonJS build of the icons.
    '^lucide-react-native$': require.resolve('lucide-react-native'),
  },
  // The first test of each file also loads React Native, which is slow on a busy machine.
  testTimeout: 60000,
}
