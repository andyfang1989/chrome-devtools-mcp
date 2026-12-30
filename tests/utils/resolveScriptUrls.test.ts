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

  it('uses one source per URL even when another script resolves first', async () => {
    const app = Promise.withResolvers<string>();
    const lookups: string[] = [];
    const result = resolveScriptUrls(
      ['app.js', 'vendor.js', 'app.js'],
      async url => {
        lookups.push(url);
        return url === 'app.js' ? await app.promise : 'vendor';
      },
    );

    assert.deepEqual(lookups, ['app.js', 'vendor.js']);
    app.resolve('app');
    assert.deepEqual(await result, ['app', 'vendor', 'app']);
  });

  it('looks up the source again for the next batch', async () => {
    let version = 0;
    const lookup = async () => ++version;
    await resolveScriptUrls(['app.js'], lookup);
    assert.deepEqual(await resolveScriptUrls(['app.js'], lookup), [2]);
  });

  it('reports the first failing URL in order without leaving a rejection unhandled', async () => {
    const rejections: unknown[] = [];
    const onUnhandled = (reason: unknown) => rejections.push(reason);
    process.on('unhandledRejection', onUnhandled);
    try {
      // The second URL rejects sooner than the first; the first in input
      // order must still be reported, and the loser must not be orphaned.
      await assert.rejects(
        resolveScriptUrls(['slow-missing.js', 'fast-missing.js'], async url => {
          if (url === 'slow-missing.js') {
            await new Promise(resolve => setTimeout(resolve, 10));
            throw new Error('No parsed script matches slow-missing.js');
          }
          throw new Error('No parsed script matches fast-missing.js');
        }),
        /slow-missing\.js/,
      );
      // Let any orphaned rejection surface before asserting none did.
      await new Promise(resolve => setTimeout(resolve, 20));
      assert.deepEqual(rejections, []);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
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
