// @vitest-environment node
// Reads files only; no DOM needed. Keeping jsdom out of this worker matters on a cold `npm ci`: jsdom
// loading dominated cold runs (about 78% of 54-63 s) and Vitest 5 fails a worker that has not started
// within its fixed 60 s START_TIMEOUT.
// Repository policy for the frontend (constraints C3, C6, C8 in docs/DECISIONS.md).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PRODUCTION_CSP } from '../vite.config.js';

// Vitest runs from the frontend directory (npm test); fail loudly if not.
const ROOT = process.cwd();
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
if (pkg.name !== 'nyayam-frontend') throw new Error(`run the policy test from frontend/, not ${ROOT}`);
const declared = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const sourceFiles = walk(join(ROOT, 'src'));

describe('frontend repository policy', () => {
  it('C8: no TypeScript — no .ts/.tsx sources, no typescript dependency, no tsconfig', () => {
    expect(sourceFiles.filter((f) => ['.ts', '.tsx', '.mts', '.cts'].includes(extname(f)))).toEqual([]);
    expect(declared.filter((d) => d === 'typescript' || d.startsWith('@types/'))).toEqual([]);
    expect(readdirSync(ROOT).filter((f) => f.startsWith('tsconfig'))).toEqual([]);
  });

  it('C3: no hosted-AI SDKs among declared dependencies', () => {
    const forbidden = ['openai', '@anthropic-ai/sdk', '@google/generative-ai', '@google/genai', 'groq-sdk', 'cohere-ai',
      'together-ai', 'replicate', '@huggingface/inference', '@mistralai/mistralai', 'ai', '@ai-sdk/openai'];
    expect(declared.filter((d) => forbidden.includes(d))).toEqual([]);
  });

  it('C6: no external URLs in index.html or source (no CDNs, remote fonts, analytics)', () => {
    const files = [join(ROOT, 'index.html'), ...sourceFiles.filter((f) => /\.(jsx?|css|html)$/.test(f))];
    const offenders = files.flatMap((f) => {
      const text = readFileSync(f, 'utf8');
      const urls = text.match(/(?:src|href|url\()\s*=?\s*["']?(https?:)?\/\/[^"')\s]+/g) ?? [];
      return urls.map((u) => `${f}: ${u}`);
    });
    expect(offenders).toEqual([]);
  });

  it('C6: the reverse proxy sends exactly the production CSP that the E2E suite tests', () => {
    const caddyfile = readFileSync(join(ROOT, '..', 'deploy', 'proxy', 'Caddyfile'), 'utf8');
    const sent = caddyfile.match(/Content-Security-Policy "([^"]+)"/g) ?? [];
    expect(sent).toEqual([`Content-Security-Policy "${PRODUCTION_CSP}"`]);
  });
});
