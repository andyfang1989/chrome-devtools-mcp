// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import sinon from 'sinon';

import {resolveUpstreamUrl} from '../../src/utils/resolveUpstreamUrl.js';

describe('resolveUpstreamUrl', () => {
  const url = new URL('https://cdn.example/app.js');

  it('returns the final response after following a redirect', async () => {
    const fetch = sinon.stub(globalThis, 'fetch');
    fetch.onFirstCall().resolves(
      new Response(null, {
        status: 302,
        headers: {location: '/v2/app.js'},
      }),
    );
    fetch.onSecondCall().resolves(
      new Response('ok', {
        headers: {'content-type': 'text/javascript'},
      }),
    );
    const result = await resolveUpstreamUrl(url, {policy: {}});
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('content-type'), 'text/javascript');
    assert.deepEqual(result.body, new TextEncoder().encode('ok'));
  });
});
