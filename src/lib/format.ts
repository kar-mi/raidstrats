import type { HpWindow } from '../types';

/** Two-digit numbering: 1 → "01". */
export const pad = (n: number) => String(n).padStart(2, '0');

/** "1 raid", "3 raids". Pass `plural` for irregular words. */
export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** Each window as text: a single trigger point, until the kill, or a range. */
function windowsText(windows: HpWindow[], point: (from: number) => string, kill: (from: number) => string, range: (from: number, to: number) => string): string {
  return windows.map(w => w.to === undefined ? point(w.from) : w.to === 0 ? kill(w.from) : range(w.from, w.to)).join(', ');
}

/** "66%", "80% → kill", "90–80%"; prefixed with "~" when the timing is an estimate. */
export function formatHp(windows: HpWindow[], approx = false): string {
  const text = windowsText(windows, f => `${f}%`, f => `${f}% → kill`, (f, t) => `${f}–${t}%`);
  return approx ? `~${text}` : text;
}

/** Accessible description of an HP bar. */
export function describeHp(windows: HpWindow[], approx = false): string {
  const text = windowsText(windows, f => `at ${f}% boss HP`, f => `from ${f}% boss HP until the kill`, (f, t) => `between ${f}% and ${t}% boss HP`);
  return approx ? `Roughly ${text}` : text[0].toUpperCase() + text.slice(1);
}
