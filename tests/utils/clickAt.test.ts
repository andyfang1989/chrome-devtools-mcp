// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {describe, it} from 'node:test';
import sinon from 'sinon';

import {dispatchClick} from '../../src/utils/clickAt.js';

describe('dispatchClick', () => {
  it('preserves fractional CSS coordinates and double clicks', async () => {
    const click = sinon.stub().resolves();
    await dispatchClick({mouse: {click}}, {x: 12.5, y: 8.25, dblClick: true});
    sinon.assert.calledOnceWithExactly(click, 12.5, 8.25, {count: 2});
  });
});
