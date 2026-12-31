// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import sinon from 'sinon';

import {dispatchClick} from '../../src/utils/clickAt.js';

describe('dispatchClick', () => {
  it('preserves fractional CSS coordinates and double clicks', async () => {
    const click = sinon.stub().resolves();
    const page = {
      viewport: () => ({width: 800, height: 600}),
      evaluate: async () => assert.fail('Unnecessary viewport probe'),
      mouse: {click},
    };
    await dispatchClick(page, {x: 12.5, y: 8.25, dblClick: true});
    sinon.assert.calledOnceWithExactly(click, 12.5, 8.25, {count: 2});
  });

  it('uses the current native window dimensions after a resize', async () => {
    let width = 800;
    const click = sinon.stub().resolves();
    // deviceScaleFactor must not widen the bound: mouse.click takes CSS pixels,
    // and the window is CSS pixels, so a high-DPR display still rejects a point
    // outside the CSS viewport.
    const page = {
      viewport: () => null,
      evaluate: async () => ({width, height: 600, deviceScaleFactor: 2}),
      mouse: {click},
    };
    const point = {x: 640, y: 120};
    await dispatchClick(page, point);
    width = 640;
    await assert.rejects(dispatchClick(page, point), /outside the viewport/);
    sinon.assert.calledOnceWithExactly(click, 640, 120, {count: 1});
  });

  it('dispatches when the viewport probe fails', async () => {
    const click = sinon.stub().resolves();
    const page = {
      viewport: () => null,
      evaluate: async () => {
        throw new Error('Execution context was destroyed');
      },
      mouse: {click},
    };
    await dispatchClick(page, {x: 640, y: 120});
    sinon.assert.calledOnceWithExactly(click, 640, 120, {count: 1});
  });

  it('rejects a negative coordinate before sending input', async () => {
    const click = sinon.stub().resolves();
    const page = {
      viewport: () => null,
      evaluate: async () => null,
      mouse: {click},
    };
    await assert.rejects(dispatchClick(page, {x: 0, y: -1}), /non-negative/);
    sinon.assert.notCalled(click);
  });
});
