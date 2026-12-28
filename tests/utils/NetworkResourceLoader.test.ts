// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {NetworkResourceLoader} from '../../src/utils/NetworkResourceLoader.js';

describe('NetworkResourceLoader', () => {
  it('passes the full resource URL and the current policy to the reader', async () => {
    const url = new URL('https://example.com/app.js.map?version=2');
    const policy = {allowedUrlPattern: ['https://example.com/*']};
    const loader = new NetworkResourceLoader(async (requested, current) => {
      assert.equal(requested.href, url.href);
      assert.equal(current, policy);
      return 'map contents';
    });
    assert.equal(await loader.load(url, policy), 'map contents');
  });
});
