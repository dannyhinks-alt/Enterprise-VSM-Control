import { describe, expect, it } from 'vitest';
import { fmtDays, fmtDelta, fmtPct, fmtNum } from './formatters';

describe('shared formatter', () => {
  it('formats 0–100 points once as a percentage (never 9,500%)', () => {
    expect(fmtPct(95)).toBe('95%');
    expect(fmtPct(100)).toBe('100%');
    expect(fmtPct(7.28, 1)).toBe('7.3%');
  });
  it('is NaN-safe', () => {
    expect(fmtPct(NaN)).toBe('—');
    expect(fmtDays(Infinity)).toBe('—');
    expect(fmtNum(NaN)).toBe('—');
  });
  it('formats days and deltas', () => {
    expect(fmtDays(0.4)).toBe('0.4 d');
    expect(fmtDays(4.6)).toBe('4.6 d');
    expect(fmtDelta(-8.4, 'days')).toBe('−8.4 d');
  });
});
