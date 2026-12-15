import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const RETIRED_RADIUS =
  'Retired radius class: use rounded (2px badges), rounded-lg (4px controls), rounded-xl (8px surfaces) or rounded-full. See docs/design/DESIGN.md.'

export default defineConfig([
  globalIgnores(['dist', 'specs', 'playwright-report', 'test-results']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // Radius scale (docs/design/DESIGN.md): rounded / rounded-lg / rounded-xl / rounded-full only.
      // shortcut: 'warn' until the radius sweeps land (#167), then switch to 'error'.
      'no-restricted-syntax': ['warn',
        { selector: "Literal[value=/(^|[\\s:])rounded(-[trblse]{1,2})?-(md|2xl|3xl|\\[[^\\]]+\\])(?=$|\\s)/]", message: RETIRED_RADIUS },
        { selector: "TemplateElement[value.raw=/(^|[\\s:])rounded(-[trblse]{1,2})?-(md|2xl|3xl|\\[[^\\]]+\\])(?=$|\\s)/]", message: RETIRED_RADIUS },
      ],
    },
  },
  {
    // Playwright runs in Node; its fixture callback `use` is not a React hook.
    files: ['e2e/**/*.ts', 'playwright.config.ts', 'vite.e2e.config.ts'],
    languageOptions: { globals: globals.node },
    rules: {
      'react-hooks/rules-of-hooks': 'off',
      'react-refresh/only-export-components': 'off',
    },
  },
])
