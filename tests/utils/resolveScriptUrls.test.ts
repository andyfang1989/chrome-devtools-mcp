// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {resolveScriptUrls} from '../../src/utils/resolveScriptUrls.js';

describe('resolveScriptUrls', () => {
  it('supports clearing all logpoints', async () => {
    const result = await resolveScriptUrls([], async () => assert.fail());
    assert.deepEqual(result, []);
  });

  it('propagates a missing source error unchanged', async () => {
    const error = new Error('No parsed script matches missing.js');
    await assert.rejects(
      resolveScriptUrls(['app.js', 'missing.js'], async url => {
        if (url === 'missing.js') {
          throw error;
        }
        return url;
      }),
      reason => reason === error,
    );
  });
});
