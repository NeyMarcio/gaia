import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['index.html', 'src/conteudo/cursos.gerado.js'] },
  js.configs.recommended,
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  {
    files: ['testes/**/*.js', 'ferramentas/*.mjs', '*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    rules: {
      'no-unused-vars': ['error', { caughtErrors: 'none', ignoreRestSiblings: true }],
      'no-irregular-whitespace': 'off',
    },
  },
];
