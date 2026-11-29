export default [
  {
    // Only lint JS files — TypeScript is validated by tsc (typecheck script)
    files: ['src/**/*.js'],
    rules: {},
  },
  {
    ignores: ['src/**/*.ts', 'dist/**', 'node_modules/**'],
  },
];
