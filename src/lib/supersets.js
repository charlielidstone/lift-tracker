// supersets — PURE layout logic for grouping plan exercises into supersets.
// No React, no I/O → unit-tested in supersets.test.js.
//
// A plan exercise carries an optional `supersetGroup` tag (a short label the app
// stores, e.g. 'A'/'B'). Exercises in the same plan sharing a non-null tag are a
// SUPERSET (done back-to-back); null = standalone. This module turns a
// position-ordered list into render BLOCKS so the editor and Today checklist can
// bracket superset members together under one "Superset A" header.

// Selectable labels the UI offers. Short + human — stored verbatim as the tag.
export const SUPERSET_LABELS = ['A', 'B', 'C', 'D'];

// Group an ordered list of items (each with a `supersetGroup` tag) into render
// blocks, preserving FIRST-APPEARANCE order: a block lands where its first member
// appears, and all members of a group are collected into that one block (so the
// bracket is contiguous even if the raw list interleaves groups).
//
// Returns [{ key, label, isSuperset, items: [...] }]:
//   • standalone (null tag) → its own block, isSuperset:false, label:null
//   • a tag with ≥2 members → one block, isSuperset:true, label:<tag>
//   • a tag with exactly 1 member → treated as standalone (a half-built superset
//     shouldn't render a bracket), isSuperset:false, label:null
// `getGroup` extracts the tag (default `item.supersetGroup`); `getKey` gives a
// stable React key per item (default `item.id`).
export function buildSupersetLayout(
  items,
  getGroup = (it) => it.supersetGroup ?? null,
  getKey = (it) => it.id,
) {
  const blocks = [];
  const byTag = new Map(); // tag → block (only for non-null tags)
  items.forEach((it, i) => {
    const tag = getGroup(it) ?? null;
    if (tag == null) {
      blocks.push({ key: `s:${getKey(it) ?? i}`, label: null, isSuperset: false, items: [it] });
      return;
    }
    const existing = byTag.get(tag);
    if (existing) {
      existing.items.push(it);
    } else {
      const block = { key: `g:${tag}`, label: tag, isSuperset: false, items: [it] };
      byTag.set(tag, block);
      blocks.push(block);
    }
  });
  // A group only COUNTS as a superset once it has ≥2 members.
  for (const block of blocks) {
    if (block.label != null) block.isSuperset = block.items.length > 1;
    if (block.label != null && !block.isSuperset) block.label = null; // lone member → plain
  }
  return blocks;
}

// Flatten layout blocks back to a single ordered item list (group members
// contiguous). Handy for rendering a list where only the headers differ.
export function layoutToItems(blocks) {
  return blocks.flatMap((b) => b.items);
}
