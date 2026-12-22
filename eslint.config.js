import globals from 'globals';
import pluginJs from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import pluginAstro from 'eslint-plugin-astro';

export default [
  {
    ignores: ['.astro', 'dist', 'web'],
  },
  {
    languageOptions: {
      globals: {
        astro: 'writable',
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  {
    files: ['**/*.astro'],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          globalReturn: true,
        },
      },
    },
  },
  pluginJs.configs.recommended,
  stylistic.configs.customize({
    semi: true,
    jsx: false,
  }),
  ...pluginAstro.configs.recommended,
  {
    rules: {
      '@stylistic/list-style': 'off',
      'astro/no-exports-from-components': 'off',
    },
  },
];
