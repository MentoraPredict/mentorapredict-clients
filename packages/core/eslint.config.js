import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(js.configs.recommended, ...tseslint.configs.recommended, {
  // This package runs in a browser and in a phone: it cannot depend on a user interface library.
  files: ['src/**/*.ts'],
  rules: {
    'no-restricted-imports': ['error', { patterns: ['react', 'react-*', '@/*', '@features/*'] }],
  },
})
