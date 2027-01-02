// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {resolveRequestId} from '../../src/utils/requestId.js';

interface Request {
  id: string;
  stableId: number;
}

function createHistory(current: Request[], previous: Request[] = []) {
  return {
    getData: () => current,
    find: (matches: (item: Request) => boolean) =>
      current.find(matches) ?? previous.find(matches),
    getIdForResource: (item: Request) => item.stableId,
  };
}

describe('resolveRequestId', () => {
  it('uses the first matching request, including preserved history', () => {
    const history = createHistory(
      [
        {id: 'page', stableId: 2},
        {id: 'page', stableId: 3},
      ],
      [{id: 'script', stableId: 1}],
    );
    assert.equal(resolveRequestId(history, 'page'), 2);
    assert.equal(resolveRequestId(history, 'script'), 1);
  });

  it('finds a request that arrives after the first lookup', () => {
    const current: Request[] = [];
    const history = createHistory(current);
    assert.equal(resolveRequestId(history, 'asset'), undefined);
    current.push({id: 'asset', stableId: 4});
    assert.equal(resolveRequestId(history, 'asset'), 4);
  });
});
