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

  it('reuses a listing without sharing the returned map', async () => {
    let reads = 0;
    const inventory = new ExtensionInventory(async () => {
      reads++;
      return new Map([['a', {name: 'Inspector'}]]);
    });

    const first = await inventory.list();
    first.clear();
    assert.deepEqual([...(await inventory.list()).keys()], ['a']);
    assert.equal(reads, 1);
  });

  it('retries a failed enumeration', async () => {
    let attempts = 0;
    const inventory = new ExtensionInventory(async () => {
      if (++attempts === 1) {
        throw new Error('Browser disconnected');
      }
      return new Map([['b', {name: 'Tools'}]]);
    });

    await assert.rejects(inventory.list(), /Browser disconnected/);
    assert.ok((await inventory.list()).has('b'));
  });
});
