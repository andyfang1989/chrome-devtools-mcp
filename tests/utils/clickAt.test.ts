// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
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

  it('accepts a point inside the emulated viewport', async () => {
    const click = sinon.stub().resolves();
    const viewport = () => ({width: 800, height: 600});
    await dispatchClick({viewport, mouse: {click}}, {x: 120, y: 48});
    sinon.assert.calledOnceWithExactly(click, 120, 48, {count: 1});
  });

  it('rejects negative coordinates even without emulation', async () => {
    const click = sinon.stub().resolves();
    await assert.rejects(
      dispatchClick({viewport: () => null, mouse: {click}}, {x: -3, y: 20}),
      /non-negative/,
    );
    sinon.assert.notCalled(click);
  });

  it('rejects clicks outside the configured viewport', async () => {
    const click = sinon.stub().resolves();
    const viewport = () => ({width: 800, height: 600});
    await assert.rejects(
      dispatchClick({viewport, mouse: {click}}, {x: 120, y: 700}),
      /outside the 800x600 viewport/,
    );
    sinon.assert.notCalled(click);
  });
});
