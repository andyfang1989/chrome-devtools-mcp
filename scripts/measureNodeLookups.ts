// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {HeapNodeLookup} from '../src/utils/HeapNodeLookup.js';

// Build an ID-to-index fixture from the same file as the heap manager tests.
// Count proxy calls only. No worker process or wall-clock measurements.
const heap = JSON.parse(
  readFileSync('tests/fixtures/example.heapsnapshot', 'utf8'),
);
const fields: string[] = heap.snapshot.meta.node_fields;
const nodes: number[] = heap.nodes;
const idOffset = fields.indexOf('id');
assert.ok(idOffset >= 0);
const indices = new Map<number, number>();
for (let offset = 0; offset < nodes.length; offset += fields.length) {
  indices.set(nodes[offset + idOffset], offset);
}

async function measure(label: string, ids: number[]): Promise<void> {
  let calls = 0;
  const lookup = new HeapNodeLookup({
    async nodeIndexForId(id) {
      calls++;
      return indices.get(id);
    },
  });
  for (const id of ids) {
    assert.equal(await lookup.requireIndex(id), indices.get(id));
  }
  console.log(`${label} — ${ids.length} inspections, ${calls} index lookups`);
}

const ids = [...indices.keys()].slice(-100);
assert.equal(ids.length, 100);
await measure(
  'Five views per object',
  ids.flatMap(id => [id, id, id, id, id]),
);
await measure('One view per object', ids);
await measure('Alternating two objects', [ids[0], ids[1], ids[0], ids[1]]);
