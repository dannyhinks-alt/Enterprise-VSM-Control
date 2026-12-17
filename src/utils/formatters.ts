/**
 * The ONE shared formatter module. Percentages are stored as 0–100 POINTS
 * everywhere in the engine, so `fmtPct(95)` → "95%" — never multiplied again
 * (no "9,500%"). All formatters are NaN-safe and render "—" for bad input.
 */

const nf = (dp: number) => new Intl.NumberFormat('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: dp });
const ok = (v: number) => typeof v === 'number' && Number.isFinite(v);

export function fmtNum(v: number, dp = 1): string {
  return ok(v) ? nf(dp).format(v) : '—';
}

/** Value already in 0–100 points → "95%". */
export function fmtPct(points: number, dp = 0): string {
  return ok(points) ? `${nf(dp).format(points)}%` : '—';
}

/** Working days, adaptive precision: 0.42 d, 4.6 d, 34 d. */
export function fmtDays(d: number): string {
  if (!ok(d)) return '—';
  if (d === 0) return '0 d';
  if (d < 1) return `${nf(2).format(d)} d`;
  if (d < 20) return `${nf(1).format(d)} d`;
  return `${nf(0).format(d)} d`;
}

/** Working days with an approximate calendar-month hint for long programmes. */
export function fmtDaysLong(d: number, workingDaysPerYear = 230): string {
  if (!ok(d)) return '—';
  if (d < 40) return fmtDays(d);
  const months = (d / Math.max(1, workingDaysPerYear)) * 12;
  return `${fmtDays(d)} (≈${nf(1).format(months)} mo)`;
}

export function fmtHours(h: number): string {
  if (!ok(h)) return '—';
  if (h < 1) return `${nf(0).format(h * 60)} min`;
  return `${nf(1).format(h)} h`;
}

export function fmtSeconds(s: number): string {
  if (!ok(s)) return '—';
  if (s < 120) return `${nf(0).format(s)} s`;
  if (s < 7200) return `${nf(1).format(s / 60)} min`;
  return `${nf(1).format(s / 3600)} h`;
}

export function fmtUnits(u: number): string {
  if (!ok(u)) return '—';
  return u < 10 ? nf(2).format(u) : nf(0).format(u);
}

/** Signed delta with unit, e.g. "−8.4 d" / "+2%". */
export function fmtDelta(v: number, unit: 'days' | 'pct' | 'units' | 'count'): string {
  if (!ok(v) || Math.abs(v) < 1e-9) return '±0';
  const sign = v > 0 ? '+' : '−';
  const a = Math.abs(v);
  const body = unit === 'days' ? fmtDays(a) : unit === 'pct' ? fmtPct(a, 1) : unit === 'units' ? fmtUnits(a) : nf(0).format(a);
  return `${sign}${body}`;
}
