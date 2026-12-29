// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {describe, it} from 'node:test';
import sinon from 'sinon';

import {dispatchClick} from '../../src/utils/clickAt.js';

describe('dispatchClick', () => {
  it('forwards CSS coordinates when no viewport is emulated', async () => {
    const click = sinon.stub().resolves();
    await dispatchClick(
      {viewport: () => null, mouse: {click}},
      {x: 12.5, y: 30, dblClick: true},
    );
    sinon.assert.calledOnceWithExactly(click, 12.5, 30, {count: 2});
  });
});
