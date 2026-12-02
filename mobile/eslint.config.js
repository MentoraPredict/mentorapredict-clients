const js = require('@eslint/js')
const reactHooks = require('eslint-plugin-react-hooks')
const globals = require('globals')
const tseslint = require('typescript-eslint')

// Atomic design: a layer only imports from the layers below it.
const LAYERS = ['atoms', 'molecules', 'organisms', 'templates']

const layerRules = LAYERS.map((layer, index) => ({
  files: [`src/components/${layer}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: [...LAYERS.slice(index + 1).map((upper) => `@/components/${upper}/*`), '@/app/*', '@features/*'],
            message: `The ${layer} layer cannot import from a higher layer.`,
          },
        ],
      },
    ],
  },
}))

// Each module owns its folder: one module never imports another one (DOC-UXD-04, section 3).
const featureRules = ['a', 'b', 'c'].map((feature) => ({
  files: [`features/${feature}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['a', 'b', 'c']
              .filter((other) => other !== feature)
              .flatMap((other) => [`@features/${other}/*`, `**/${other}/*`]),
            message: 'A module cannot import another module. Move shared code to src.',
          },
        ],
      },
    ],
  },
}))

module.exports = tseslint.config(
  { ignores: ['dist', 'coverage', '.expo', 'expo-env.d.ts'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  { languageOptions: { globals: { ...globals.node, __DEV__: 'readonly' } } },
  // Configuration files run in Node as CommonJS, and the demo session is loaded only in development.
  { files: ['*.config.js', 'jest.setup.js', 'src/auth/createSession.ts'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
  ...layerRules,
  ...featureRules,
)
