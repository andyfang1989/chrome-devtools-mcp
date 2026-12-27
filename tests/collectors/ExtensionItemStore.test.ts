// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {ExtensionItemStore} from '../../src/collectors/ExtensionItemStore.js';
import {stableIdSymbol} from '../../src/utils/id.js';

describe('ExtensionItemStore', () => {
  it('keeps the most recent items in order and releases the oldest', () => {
    const removed: string[] = [];
    const store = new ExtensionItemStore<{text: string}>(2, item => {
      removed.push(item.text);
    });
    for (const text of ['one', 'two', 'three']) {
      store.addLog('alpha', {text});
    }
    const items = store.getData('alpha');
    assert.deepEqual(
      items.map(item => item.text),
      ['two', 'three'],
    );
    assert.deepEqual(removed, ['one']);
    const id = items[0][stableIdSymbol];
    assert.ok(id !== undefined);
    assert.equal(store.getById('alpha', id), items[0]);
  });

  it('distinguishes an unknown extension from an unknown item', () => {
    const store = new ExtensionItemStore<object>(2);
    store.addLog('alpha', {});
    assert.throws(
      () => store.getById('beta', 1),
      /No items found for extension beta/,
    );
    assert.throws(
      () => store.getById('alpha', 9),
      /Item 9 not found for extension alpha/,
    );
  });
});
