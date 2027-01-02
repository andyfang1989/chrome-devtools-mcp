// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import sinon from 'sinon';

import {dispatchClick} from '../../src/utils/clickAt.js';

describe('dispatchClick', () => {
  it('forwards CSS coordinates without requiring an emulated viewport', async () => {
    const click = sinon.stub().resolves();
    const page = {
      viewport: () => assert.fail('Unexpected probe'),
      mouse: {click},
    };
    await dispatchClick(page, {x: 15.25, y: 31.5, dblClick: true});
    sinon.assert.calledOnceWithExactly(click, 15.25, 31.5, {count: 2});
  });
});
