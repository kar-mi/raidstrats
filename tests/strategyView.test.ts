import { describe, expect, test } from 'bun:test';
import { StrategyView } from '../src/lib/StrategyView';
import type { Phase, Strategy } from '../src/types';

const phase = (id: string, extra: Partial<Phase> = {}): Phase => ({ id, title: id.toUpperCase(), summary: '', steps: [], ...extra });
const strategy = (s: Partial<Strategy>): Strategy => ({ id: 's', name: 'S', overview: '', reminders: [], updated: '2026-01-01', phases: [], ...s });

describe('StrategyView.toc', () => {
  test('fight layout nests attacks and mechanics under their groups', () => {
    const view = new StrategyView(strategy({
      attacks: [{ id: 'swipe', name: 'Swipe', description: '' }],
      phases: [phase('orbs', { repeats: true }), phase('bingo', { hp: [{ from: 50 }] })],
    }));
    expect(view.toc).toEqual([
      { id: 'overview', label: 'Overview' },
      { id: 'attacks', label: 'Basic attacks', children: [{ id: 'attack-swipe', label: 'Swipe' }] },
      { id: 'repeating', label: 'Repeating mechanics', children: [{ id: 'phase-orbs', label: 'ORBS' }] },
      { id: 'timeline', label: 'Fight timeline', children: [{ id: 'phase-bingo', label: 'BINGO' }] },
      { id: 'resources', label: 'Videos & resources' },
    ]);
    expect(view.tocIds).toEqual(['overview', 'attacks', 'repeating', 'phase-orbs', 'timeline', 'phase-bingo', 'resources']);
  });

  test('fight layout leaves out empty groups', () => {
    const view = new StrategyView(strategy({ phases: [phase('orbs', { repeats: true })] }));
    expect(view.toc.map(e => e.id)).toEqual(['overview', 'repeating', 'resources']);
  });

  test('phase layout lists each phase at the top level', () => {
    const view = new StrategyView(strategy({ phases: [phase('one'), phase('two')] }));
    expect(view.toc).toEqual([
      { id: 'overview', label: 'Overview' },
      { id: 'phase-one', label: 'ONE' },
      { id: 'phase-two', label: 'TWO' },
      { id: 'resources', label: 'Videos & resources' },
    ]);
  });
});

describe('StrategyView.animation', () => {
  const anim = (id: string) => ({ id }) as unknown as NonNullable<Phase['animations']>[number];
  const view = new StrategyView(strategy({
    phases: [phase('orbs', { repeats: true, animations: [anim('wheel')] }), phase('bingo', { hp: [{ from: 50 }], animations: [anim('eye')] })],
  }));

  test('finds animations in repeating and timeline phases', () => {
    expect(view.animation('wheel')?.id).toBe('wheel');
    expect(view.animation('eye')?.id).toBe('eye');
  });

  test('returns undefined for an unknown id', () => {
    expect(view.animation('bogus')).toBeUndefined();
  });
});
