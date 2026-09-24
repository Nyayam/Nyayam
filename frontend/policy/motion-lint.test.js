// Motion lint rules (W02-08): each rule rejects a planted violation and accepts the allowed form.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint({ cwd: process.cwd() });

async function problems(code, filePath) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.ruleId === 'no-restricted-imports' || m.ruleId === 'no-restricted-syntax');
}

describe('motion lint rules', () => {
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
