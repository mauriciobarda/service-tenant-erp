import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import eslintConfigPrettier from 'eslint-config-prettier'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import security from 'eslint-plugin-security'
import pluginN from 'eslint-plugin-n'
import vitest from '@vitest/eslint-plugin'

export default defineConfig([
  // Global ignores
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/node_modules/**'
    ]
  },

  // Base configurations
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // API App context (Node.js backend)
  {
    files: ['apps/api/**/*.{js,mjs,cjs,ts,mts,cts}'],
    plugins: {
      n: pluginN,
      security: security
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.node
    },
    rules: {
      ...security.configs.recommended.rules,
      ...pluginN.configs['recommended-module'].rules,

      'no-console': ['error', { allow: ['info', 'warn', 'error'] }]
    }
  },

  // Vitest tests files and helpers
  {
    files: ['**/*.test.{ts,tsx}', '**/tests/helpers/*.ts'],
    plugins: {
      vitest
    },
    rules: {
      ...vitest.configs.recommended.rules,
      'n/no-unpublished-import': ['error', { allowModules: ['vitest'] }]
    }
  },

  // Disable no-unpublished-import rule for ts config files
  {
    files: ['**/*.config.ts'],
    rules: {
      'n/no-unpublished-import': 'off'
    }
  },

  // Prettier formatting
  eslintConfigPrettier
])
