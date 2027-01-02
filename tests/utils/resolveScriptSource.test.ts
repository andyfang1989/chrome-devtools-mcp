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
});
