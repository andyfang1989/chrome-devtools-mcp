// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {collectPreservedData} from '../../src/utils/navigationHistory.js';

describe('collectPreservedData', () => {
  it('starts with an empty history', () => {
    assert.deepEqual(collectPreservedData([[]]), []);
  });

  it('returns events from earlier navigations first', () => {
    const first = {id: 1};
    const second = {id: 2};
    assert.deepEqual(collectPreservedData([[second], [first]]), [
      first,
      second,
    ]);
  });

  it('keeps earlier events across empty navigations', () => {
    const history = [[], [3], [], [2], [1]];
    assert.deepEqual(collectPreservedData(history), [1, 2, 3]);
  });

  it('lets callers consume the result without mutating the history', () => {
    const history = [
      [3, 4],
      [1, 2],
    ];
    const events = collectPreservedData(history);
    events.pop();
    assert.deepEqual(history, [
      [3, 4],
      [1, 2],
    ]);
  });
});
