// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {ExtensionInventory} from '../../src/utils/ExtensionInventory.js';

describe('ExtensionInventory', () => {
  it('lists extensions and looks them up by ID', async () => {
    const extension = {name: 'Inspector'};
    const inventory = new ExtensionInventory(
      async () => new Map([['a', extension]]),
    );

    assert.deepEqual([...(await inventory.list()).keys()], ['a']);
    assert.equal(await inventory.get('a'), extension);
    assert.equal(await inventory.get('unknown'), undefined);
  });
});
