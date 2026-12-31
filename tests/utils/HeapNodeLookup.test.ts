// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {HeapNodeLookup} from '../../src/utils/HeapNodeLookup.js';

describe('HeapNodeLookup', () => {
  it('distinguishes the first node from a missing node', async () => {
    const lookup = new HeapNodeLookup({
      nodeIndexForId: async id => (id === 1 ? 0 : undefined),
    });
    assert.equal(await lookup.requireIndex(1), 0);
    await assert.rejects(lookup.requireIndex(7), /Node with ID 7 not found/);
  });

  it('propagates worker errors and allows a retry', async () => {
    const failure = new Error('Worker unavailable');
    let attempts = 0;
    const lookup = new HeapNodeLookup({
      async nodeIndexForId() {
        if (++attempts === 1) {
          throw failure;
        }
        return 12;
      },
    });
    await assert.rejects(lookup.requireIndex(5), reason => reason === failure);
    assert.equal(await lookup.requireIndex(5), 12);
  });

  it('reuses a node index until another object is inspected', async () => {
    const calls: number[] = [];
    const lookup = new HeapNodeLookup({
      async nodeIndexForId(id) {
        calls.push(id);
        return id === 1 ? 0 : 12;
      },
    });

    assert.equal(await lookup.requireIndex(1), 0);
    assert.equal(await lookup.requireIndex(1), 0);
    assert.equal(await lookup.requireIndex(5), 12);
    assert.equal(await lookup.requireIndex(1), 0);
    assert.deepEqual(calls, [1, 5, 1]);
  });

  it('resolves the same object ID independently in another snapshot', async () => {
    const first = new HeapNodeLookup({nodeIndexForId: async () => 42});
    const second = new HeapNodeLookup({nodeIndexForId: async () => 18});

    assert.equal(await first.requireIndex(7), 42);
    assert.equal(await second.requireIndex(7), 18);
    assert.equal(await first.requireIndex(7), 42);
  });
});
