import js from '@eslint/js';
import ts from 'typescript-eslint';

export default ts.config({ ignores: ['coverage'] }, js.configs.recommended, ...ts.configs.recommended,
  // SQLite rows are untyped at this boundary.
  { rules: { '@typescript-eslint/no-explicit-any': 'off', '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } });
