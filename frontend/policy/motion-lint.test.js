// @vitest-environment node
// Reads files only; no DOM needed. Keeping jsdom out of this worker matters on a cold `npm ci`: jsdom
// loading dominated cold runs (about 78% of 54-63 s) and Vitest 5 fails a worker that has not started
// within its fixed 60 s START_TIMEOUT.
// Motion lint rules (W02-08): each rule rejects a planted violation and accepts the allowed form.
//
// The test lints with exactly the rule blocks that eslint.config.js uses (eslint.motion.js) and core ESLint
// only. Loading the full config would also load the React/a11y plugins, which measured 24 s of the 38 s cold
// start after a fresh `npm ci` (25 Sep 2026) and made this test time out.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { motionConfig } from '../eslint.motion.js';

// Importing the ESLint runtime itself reads several hundred files: 0.4 s warm, but 10.8 s measured on a cold
// file cache right after `npm ci` on a Windows laptop with antivirus scanning. It is loaded once here, with
// a bounded hook timeout, instead of inside the first test's 5 s budget.
const ESLINT_COLD_LOAD_TIMEOUT_MS = 60_000;
let eslint;

beforeAll(async () => {
  const { ESLint } = await import('eslint');
  eslint = new ESLint({
    cwd: process.cwd(),
    overrideConfigFile: true, // do not load eslint.config.js (and its plugins)
    overrideConfig: [
      {
        files: ['**/*.{js,jsx}'],
        languageOptions: { ecmaVersion: 2022, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
      },
      ...motionConfig,
    ],
  });
  await eslint.lintText('export {};', { filePath: 'src/warm-up.js' });
}, ESLINT_COLD_LOAD_TIMEOUT_MS);

async function problems(code, filePath) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.ruleId === 'no-restricted-imports' || m.ruleId === 'no-restricted-syntax');
}

describe('motion lint rules', () => {
  it('eslint.config.js applies the same motion rule blocks', () => {
    const source = readFileSync(join(process.cwd(), 'eslint.config.js'), 'utf8');
    expect(source).toMatch(/import \{ motionConfig \} from '\.\/eslint\.motion\.js';/);
    expect(source).toMatch(/\.\.\.motionConfig,\s*\];\s*$/); // last, so no later block overrides the rules
  });

  it.each([
    ["import { motion } from 'motion/react';", 'src/components/Step.jsx', /only from src\/motion/],
    ["import { motion } from 'framer-motion';", 'src/components/Step.jsx', /only from src\/motion/],
    ["import gsap from 'gsap';", 'src/components/Step.jsx', /only from src\/motion/],
    ["import gsap from 'gsap';", 'src/motion/Reveal.jsx', /GSAP is allowed only in src\/motion\/sequences/],
    ["import { AnimateView } from 'motion/react';", 'src/motion/X.jsx', /AnimateView breaks the strict CSP/],
    ["import run from '../motion/sequences/connect.js';", 'src/components/Step.jsx', /dynamic import/],
    ["import run from './sequences/connect.js';", 'src/motion/index.js', /dynamic import/],
    ['const x = <Presence mode="popLayout" />;', 'src/components/Step.jsx', /popLayout/],
    ["const mode = 'popLayout';", 'src/motion/X.jsx', /popLayout/],
    ['const x = <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} />;', 'src/pages/P.jsx', /No entrance animation/],
  ])('rejects %s in %s', async (code, file, message) => {
    const found = await problems(code, file);
    expect(found.map((m) => m.message).join('\n')).toMatch(message);
  });

  it.each([
    ["import { m, Reveal } from '../motion/index.js';", 'src/components/Step.jsx'],
    ["const load = () => import('../motion/sequences/connect.js');", 'src/components/Step.jsx'],
    ["import gsap from 'gsap';", 'src/motion/sequences/connect.js'],
    ["import * as m from 'motion/react-m';", 'src/motion/Reveal.jsx'],
    ['const x = <m.div initial={false} animate={{ y: 0 }} />;', 'src/pages/P.jsx'],
  ])('allows %s in %s', async (code, file) => {
    expect(await problems(code, file)).toEqual([]);
  });
});
