// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import sinon from 'sinon';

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
  it('scans once for repeated lookups of the selected request', () => {
    const history = createHistory([{id: 'asset', stableId: 7}]);
    const find = sinon.spy(history, 'find');
    assert.equal(resolveRequestId(history, 'asset'), 7);
    assert.equal(resolveRequestId(history, 'asset'), 7);
    sinon.assert.calledOnce(find);
  });

  it('keeps lookups independent across pages', () => {
    const first = createHistory([{id: 'asset', stableId: 7}]);
    const second = createHistory([{id: 'asset', stableId: 9}]);
    assert.equal(resolveRequestId(first, 'asset'), 7);
    assert.equal(resolveRequestId(second, 'asset'), 9);
    assert.equal(resolveRequestId(first, 'asset'), 7);
  });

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
