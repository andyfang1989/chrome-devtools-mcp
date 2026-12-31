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

  it('reports a stalled upstream URL without exposing its query', async () => {
    const clock = sinon.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    const upstream = Promise.withResolvers<Response>();
    sinon.stub(globalThis, 'fetch').returns(upstream.promise);

    const result = resolveUpstreamUrl(new URL('?token=secret', url), {
      policy: {},
    });
    const failure = assert.rejects(result, {
      message:
        'Timed out after 10000ms resolving upstream URL https://cdn.example/app.js?REDACTED',
    });
    await clock.tickAsync(10_000);
    await failure;
    upstream.reject(new Error('connection closed'));
  });

  it('preserves the original network error before the deadline', async () => {
    const error = new TypeError('fetch failed');
    sinon.stub(globalThis, 'fetch').rejects(error);
    await assert.rejects(
      resolveUpstreamUrl(url, {policy: {}}),
      reason => reason === error,
    );
  });
});
