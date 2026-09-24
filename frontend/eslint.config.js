import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import jsxA11y from 'eslint-plugin-jsx-a11y';

// ---------------------------------------------------------------------------------------------------
// Motion rules (W02-08; MEP §11.2 "module rules, lint-enforced"; UX report §7, §13.5).
// Each source file matches exactly one block below for each restricted rule, because a later flat-config
// block replaces a rule's options instead of merging them.
// ---------------------------------------------------------------------------------------------------
// Anchored regexes match bare package specifiers only (not relative paths such as '../motion/index.js').
const MOTION_LIBRARIES = '^(motion|framer-motion|gsap)(/.*)?$|^@gsap/';
const GSAP = '^gsap(/.*)?$|^@gsap/';
const SEQUENCES_STATIC = {
  group: ['**/sequences', '**/sequences/*'],
  message: 'Sequences are lazy: load them with a dynamic import(), never a static import (T-PERF-UI-01).',
};
const NO_ANIMATE_VIEW = [
  { name: 'motion/react', importNames: ['AnimateView'], message: 'AnimateView breaks the strict CSP (UX report §7).' },
  { name: 'motion/react-animate-view', message: 'AnimateView breaks the strict CSP (UX report §7).' },
];
const NO_POP_LAYOUT = {
  selector: "Literal[value='popLayout']",
  message: 'AnimatePresence mode="popLayout" injects a <style> element that the strict CSP blocks. Use Presence.',
};
const NO_ENTRANCE_ON_M = {
  selector:
    "JSXOpeningElement[name.object.name='m'] > JSXAttribute[name.name='initial']:not([value.expression.value=false])",
  message:
    'No entrance animation on essential content (UX C4). Use Presence/Reveal from src/motion, or initial={false}.',
};

export default [
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results'] },
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh, 'jsx-a11y': jsxA11y },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // The core rule does not see JSX usage: components (Capitalised) and the motion namespace `m` (<m.div>).
      'no-unused-vars': ['error', { varsIgnorePattern: '^([A-Z_]|m$)', argsIgnorePattern: '^_' }],
    },
  },
  {
    // Application code: motion only through src/motion.
    files: ['src/**/*.{js,jsx}'],
    ignores: ['src/motion/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: MOTION_LIBRARIES, message: 'Import motion only from src/motion (one motion module, MEP §11.2).' },
            SEQUENCES_STATIC,
          ],
        },
      ],
      'no-restricted-syntax': ['error', NO_POP_LAYOUT, NO_ENTRANCE_ON_M],
    },
  },
  {
    // The motion module itself: Framer Motion yes; GSAP only in sequences/, lazily.
    files: ['src/motion/**/*.{js,jsx}'],
    ignores: ['src/motion/sequences/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: NO_ANIMATE_VIEW,
          patterns: [
            { regex: GSAP, message: 'GSAP is allowed only in src/motion/sequences/ (approved sequences).' },
            SEQUENCES_STATIC,
          ],
        },
      ],
      'no-restricted-syntax': ['error', NO_POP_LAYOUT],
    },
  },
  {
    files: ['src/motion/sequences/**/*.{js,jsx}'],
    rules: {
      'no-restricted-imports': ['error', { paths: NO_ANIMATE_VIEW }],
      'no-restricted-syntax': ['error', NO_POP_LAYOUT],
    },
  },
];
