// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {pathToFileURL} from 'node:url';
import sinon from 'sinon';

import {resolveScriptSource} from '../../src/utils/resolveScriptSource.js';

describe('resolveScriptSource', () => {
  it('resolves a local path to a file URL', async () => {
    const loadResource = sinon.stub().resolves('() => 42');
    const path = 'fixtures/generated script.js';
    const source = await resolveScriptSource(undefined, path, {loadResource});

    assert.equal(source, '() => 42');
    sinon.assert.calledOnceWithExactly(loadResource, pathToFileURL(path).href);
  });

  it('uses inline source without loading a file', async () => {
    const loadResource = sinon.stub();
    const source = await resolveScriptSource('() => 1', undefined, {
      loadResource,
    });

    assert.equal(source, '() => 1');
    sinon.assert.notCalled(loadResource);
  });

  it('waits briefly for a generated script to reappear at the same URL', async () => {
    const url = 'file:///workspace/dist/app.js';
    const clock = sinon.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    const loadResource = sinon.stub();
    loadResource
      .onFirstCall()
      .rejects(Object.assign(new Error('missing'), {code: 'ENOENT'}));
    loadResource.onSecondCall().resolves('() => 2');

    const source = resolveScriptSource(undefined, url, {loadResource});
    await clock.tickAsync(49);
    sinon.assert.calledOnceWithExactly(loadResource, url);
    await clock.tickAsync(1);
    assert.equal(await source, '() => 2');
    sinon.assert.calledTwice(loadResource);
    sinon.assert.calledWithExactly(loadResource.secondCall, url);
  });

  it('reports other failures with their original cause without retrying', async () => {
    const url = 'file:///workspace/dist/app.js';
    const failure = Object.assign(new Error('denied'), {code: 'EACCES'});
    const loadResource = sinon.stub().rejects(failure);
    await assert.rejects(resolveScriptSource(undefined, url, {loadResource}), {
      message: `Unable to read script source from ${url}: denied`,
      cause: failure,
    });
    sinon.assert.calledOnceWithExactly(loadResource, url);
  });
});
