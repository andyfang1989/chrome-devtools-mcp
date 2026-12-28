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

  it('shares overlapping reads and fetches the next revision after settlement', async () => {
    const url = new URL('https://example.com/app.js.map');
    const policy = {};
    const first = Promise.withResolvers<string>();
    let reads = 0;
    const loader = new NetworkResourceLoader(() => {
      reads++;
      return reads === 1 ? first.promise : Promise.resolve('revision 2');
    });

    const a = loader.load(url, policy);
    const b = loader.load(new URL(url.href), policy);
    assert.equal(reads, 1);
    first.resolve('revision 1');
    assert.deepEqual(await Promise.all([a, b]), ['revision 1', 'revision 1']);
    assert.equal(await loader.load(url, policy), 'revision 2');
    assert.equal(reads, 2);
  });

  it('keeps query variants and policy reloads independent when reads finish out of order', async () => {
    const url = new URL('https://example.com/app.js.map?v=1');
    const policy = {allowedUrlPattern: ['https://example.com/*']};
    const updated = {allowedUrlPattern: ['https://example.com/app*']};
    const original = Promise.withResolvers<string>();
    const variant = Promise.withResolvers<string>();
    const reloaded = Promise.withResolvers<string>();
    const loader = new NetworkResourceLoader((requested, current) => {
      if (current === updated) {
        return reloaded.promise;
      }
      return requested.search === '?v=1' ? original.promise : variant.promise;
    });

    const a = loader.load(url, policy);
    const b = loader.load(new URL('?v=2', url), policy);
    const c = loader.load(url, updated);
    reloaded.resolve('new policy');
    variant.resolve('second URL');
    original.resolve('first URL');
    assert.deepEqual(await Promise.all([a, b, c]), [
      'first URL',
      'second URL',
      'new policy',
    ]);
  });
});
