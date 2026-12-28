// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {TargetInfoReader} from '../../src/utils/TargetInfoReader.js';

function page(targetId: string, title: string) {
  return {
    targetId,
    title,
    type: 'page',
    url: 'https://example.com/',
    canAccessOpener: false,
    attached: true,
  };
}

describe('TargetInfoReader', () => {
  it('keeps targets that share a URL distinct', async () => {
    const reader = new TargetInfoReader(async () => [
      page('a', 'Cart'),
      page('b', 'Receipt'),
    ]);
    const targets = await reader.read();
    assert.equal(targets.get('a')?.title, 'Cart');
    assert.equal(targets.get('b')?.title, 'Receipt');
    assert.equal(targets.get('c'), undefined);
  });

  it('shares one browser query across page sections and returns independent maps', async () => {
    let queries = 0;
    const reader = new TargetInfoReader(async () => {
      queries++;
      return [page('a', 'Cart'), page('b', 'Receipt')];
    });

    const openedPages = await reader.read();
    openedPages.delete('a');
    const pages = await reader.read();
    assert.equal(pages.get('a')?.title, 'Cart');
    assert.equal(pages.get('b')?.title, 'Receipt');
    assert.equal(queries, 1);
  });

  it('keeps data from separate browser contexts independent', async () => {
    const first = new TargetInfoReader(async () => [page('a', 'Cart')]);
    const second = new TargetInfoReader(async () => [page('a', 'Receipt')]);
    assert.equal((await first.read()).get('a')?.title, 'Cart');
    assert.equal((await second.read()).get('a')?.title, 'Receipt');
  });

  it('allows another read after a failed query', async () => {
    let attempts = 0;
    const reader = new TargetInfoReader(async () => {
      if (++attempts === 1) {
        throw new Error('Disconnected');
      }
      return [page('a', 'Cart')];
    });
    await assert.rejects(reader.read(), /Disconnected/);
    assert.equal((await reader.read()).get('a')?.title, 'Cart');
  });
});
