import { describe, it, expect } from 'vitest';
import { buildSupersetLayout, layoutToItems, SUPERSET_LABELS } from './supersets';

const ex = (id, supersetGroup = null) => ({ id, supersetGroup, name: id });

describe('buildSupersetLayout', () => {
  it('keeps standalone exercises as their own blocks in order', () => {
    const blocks = buildSupersetLayout([ex('a'), ex('b'), ex('c')]);
    expect(blocks).toHaveLength(3);
    expect(blocks.every((b) => !b.isSuperset && b.label === null)).toBe(true);
    expect(layoutToItems(blocks).map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it('groups members that share a tag into one superset block', () => {
    const blocks = buildSupersetLayout([ex('a', 'A'), ex('b', 'A'), ex('c')]);
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toMatchObject({ label: 'A', isSuperset: true });
    expect(blocks[0].items.map((i) => i.id)).toEqual(['a', 'b']);
    expect(blocks[1]).toMatchObject({ label: null, isSuperset: false });
  });

  it('collects non-adjacent members into the block at first appearance', () => {
    // A, B, A interleaved → block A (a,c) first, block B (b) second.
    const blocks = buildSupersetLayout([ex('a', 'A'), ex('b', 'B'), ex('c', 'A'), ex('d', 'B')]);
    expect(blocks.map((b) => b.label)).toEqual(['A', 'B']);
    expect(blocks[0].items.map((i) => i.id)).toEqual(['a', 'c']);
    expect(blocks[1].items.map((i) => i.id)).toEqual(['b', 'd']);
    expect(blocks.every((b) => b.isSuperset)).toBe(true);
  });

  it('treats a lone tagged member as standalone (no half-built bracket)', () => {
    const blocks = buildSupersetLayout([ex('a', 'A'), ex('b')]);
    expect(blocks[0]).toMatchObject({ isSuperset: false, label: null });
    expect(blocks[0].items.map((i) => i.id)).toEqual(['a']);
  });

  it('gives every block a stable unique key', () => {
    const blocks = buildSupersetLayout([ex('a', 'A'), ex('b', 'A'), ex('c')]);
    const keys = blocks.map((b) => b.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('supports custom accessors (checklist items keyed by exerciseId)', () => {
    const items = [
      { exerciseId: 'x1', supersetGroup: 'A' },
      { exerciseId: 'x2', supersetGroup: 'A' },
    ];
    const blocks = buildSupersetLayout(items, (i) => i.supersetGroup, (i) => i.exerciseId);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].isSuperset).toBe(true);
    expect(blocks[0].items.map((i) => i.exerciseId)).toEqual(['x1', 'x2']);
  });

  it('exposes the selectable labels', () => {
    expect(SUPERSET_LABELS).toEqual(['A', 'B', 'C', 'D']);
  });
});
