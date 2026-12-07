import type { MechanicAnimation } from '../types';
import type { Choices } from './animation/FrameResolver';

/** The non-default choices, in option order, as `option.choice` pairs joined by commas; empty when every choice is the default. Option and choice ids are slugs, so `.` and `,` never occur in them. */
export function formatVariation(animation: MechanicAnimation, choices: Choices = {}): string {
  return (animation.options ?? [])
    .filter(o => choices[o.id] && choices[o.id] !== o.choices[0].id)
    .map(o => `${o.id}.${choices[o.id]}`)
    .join(',');
}

/** Reads `formatVariation`'s output back into choices, skipping malformed pairs. Unknown ids are left for `FrameResolver.choices` to ignore. */
export function parseVariation(value: string): Choices {
  const out: Choices = {};
  for (const pair of value.split(',')) {
    const dot = pair.indexOf('.');
    if (dot > 0 && dot < pair.length - 1) out[pair.slice(0, dot)] = pair.slice(dot + 1);
  }
  return out;
}
