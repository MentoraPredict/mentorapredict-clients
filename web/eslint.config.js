import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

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
            group: [
              ...LAYERS.slice(index + 1).map((upper) => `@/components/${upper}/*`),
              '@/pages/*',
              '@/app/*',
              '@features/*',
            ],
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

export default tseslint.config(
  { ignores: ['dist', 'coverage'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  ...layerRules,
  ...featureRules,
)
