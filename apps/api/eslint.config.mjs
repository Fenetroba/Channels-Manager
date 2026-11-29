// ESLint flat config for the API
// TypeScript-aware linting requires @typescript-eslint packages.
// For now this file satisfies ESLint 9's requirement for a config file.
export default [
  {
    files: ['src/**/*.ts'],
    rules: {},
  },
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
];
