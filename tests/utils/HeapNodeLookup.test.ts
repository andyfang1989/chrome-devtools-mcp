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
});
