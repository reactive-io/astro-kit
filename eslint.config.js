import globals from 'globals';
import pluginJs from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import pluginAstro from 'eslint-plugin-astro';

export default [
  {
    ignores: [
      '.astro',
      'dist',
      'web',
      'template/.astro',
      'template/dist',
      'template/node_modules',
      'template/web',
    ],
  },
  {
    languageOptions: {
      globals: {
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
      'no-sequences': 'error',
      'eqeqeq': ['error', 'smart'],
      'no-var': 'error',
      'array-callback-return': 'error',
    },
  },
];
