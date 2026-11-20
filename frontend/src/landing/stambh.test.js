// @vitest-environment node
// The Lion Capital's light (stambh.js; DEC-066) comes down the capital with the bridge's six lines. These tests pin
// the sequence that the shader draws: in step with the lines, top to bottom, never going back, ending at rest.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEAD_MS, LINE_MS, REST, SEQUENCE_MS, STAGES, sequenceAt } from './stambh.js';

const legible = (line) => LEAD_MS + line * LINE_MS; // when line `line` (0-based) can be read

describe('the Lion Capital light sequence', () => {
  it('keeps the arc lines’ own step, so the light arrives with each line', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'landing', 'landing.css'), 'utf8');
    const arcLine = css.split('\n').find((l) => l.startsWith('.hp-arc-line {'));
    expect(arcLine).toContain(`transition-delay: calc(var(--i) * ${LINE_MS}ms)`);
  });

  it('waits unlit and in greyscale until the first line can be read', () => {
    for (const ms of [-Infinity, -1, 0, LEAD_MS - 1]) {
      const s = sequenceAt(ms);
      expect(s.level).toBe(0);
      expect(s.front).toBeLessThan(0); // nothing developed yet
      expect(s.rest).toBe(0);
    }
  });

  it('lights one part per line, from the lions’ faces down to the lotus', () => {
    STAGES.forEach((stage, line) => {
      expect(sequenceAt(legible(line)).y).toBeCloseTo(stage.y, 5);
    });
    const ys = STAGES.map((s) => s.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    expect(ys[0]).toBeGreaterThan(0);
    expect(ys.at(-1)).toBeLessThan(1);
  });

  it('brings the colour down just ahead of the light, never back up, without a jump', () => {
    let previous = sequenceAt(LEAD_MS);
    for (let ms = LEAD_MS + 1; ms <= SEQUENCE_MS + 50; ms += 1) {
      const s = sequenceAt(ms);
      expect(s.front).toBeGreaterThanOrEqual(previous.front - 1e-9);
      expect(s.front - previous.front).toBeLessThan(0.01);
      if (s.rest === 0) expect(s.front).toBeGreaterThanOrEqual(s.y);
      previous = s;
    }
  });

  it('ends with the whole capital in its own colour, under the resting light', () => {
    for (const ms of [SEQUENCE_MS, SEQUENCE_MS + 1000, Infinity]) {
      const s = sequenceAt(ms);
      expect(s.rest).toBe(1);
      expect(s.front).toBeGreaterThan(1); // past the base: all developed
      expect(s).toMatchObject(REST);
    }
    expect(sequenceAt(legible(STAGES.length)).rest).toBe(0); // the sixth line starts the settling
  });
});
