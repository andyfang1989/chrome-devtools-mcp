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
      evaluate: () => assert.fail('Unexpected probe'),
      mouse: {click},
    };
    await dispatchClick(page, {x: 15.25, y: 31.5, dblClick: true});
    sinon.assert.calledOnceWithExactly(click, 15.25, 31.5, {count: 2});
  });

  it('maps a resized screenshot to the CSS viewport', async () => {
    const click = sinon.stub().resolves();
    const page = {
      viewport: () => ({width: 800, height: 600}),
      evaluate: () => assert.fail('Unexpected probe'),
      mouse: {click},
    };
    await dispatchClick(page, {
      x: 120,
      y: 75,
      screenshotWidth: 400,
      screenshotHeight: 300,
    });
    sinon.assert.calledOnceWithExactly(click, 240, 150, {count: 1});
  });

  it('falls back to the window size when no viewport is emulated', async () => {
    const click = sinon.stub().resolves();
    const page = {
      viewport: () => null,
      evaluate: async () => ({width: 800, height: 600}),
      mouse: {click},
    };
    await dispatchClick(page, {
      x: 120,
      y: 75,
      screenshotWidth: 400,
      screenshotHeight: 300,
    });
    sinon.assert.calledOnceWithExactly(click, 240, 150, {count: 1});
  });

  it('clamps a far-edge point to the last addressable pixel', async () => {
    const click = sinon.stub().resolves();
    const page = {
      viewport: () => ({width: 400, height: 300}),
      evaluate: () => assert.fail('Unexpected probe'),
      mouse: {click},
    };
    await dispatchClick(page, {
      x: 400,
      y: 300,
      screenshotWidth: 400,
      screenshotHeight: 300,
    });
    sinon.assert.calledOnceWithExactly(click, 399, 299, {count: 1});
  });

  it('rejects incomplete dimensions and points outside the image', async () => {
    const click = sinon.stub().resolves();
    const page = {
      viewport: () => ({width: 800, height: 600}),
      evaluate: () => assert.fail('Unexpected probe'),
      mouse: {click},
    };
    const point = {x: 450, y: 15, screenshotWidth: 400};
    await assert.rejects(dispatchClick(page, point), /together/);
    await assert.rejects(
      dispatchClick(page, {...point, screenshotHeight: 300}),
      /outside/,
    );
    sinon.assert.notCalled(click);
  });
});
