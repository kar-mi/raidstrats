import type { HpWindow } from '../types';

/** "66%", "80% → kill", "90–80%"; prefixed with "~" when the timing is an estimate. */
export function formatHp(windows: HpWindow[], approx = false): string {
  const text = windows.map(w => w.to === undefined ? `${w.from}%` : w.to === 0 ? `${w.from}% → kill` : `${w.from}–${w.to}%`).join(', ');
  return approx ? `~${text}` : text;
}

/** Accessible description of an HP bar. */
export function describeHp(windows: HpWindow[], approx = false): string {
  const text = windows.map(w => w.to === undefined ? `at ${w.from}% boss HP` : w.to === 0 ? `from ${w.from}% boss HP until the kill` : `between ${w.from}% and ${w.to}% boss HP`).join(', ');
  return approx ? `Roughly ${text}` : text[0].toUpperCase() + text.slice(1);
}
