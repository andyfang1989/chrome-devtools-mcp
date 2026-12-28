// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert';
import {describe, it} from 'node:test';

import {zod} from '../../src/third_party/index.js';
import {clickCoordinates} from '../../src/utils/clickCoordinates.js';

describe('click_at coordinates', () => {
  const schema = zod.object(clickCoordinates).strict();

  it('passes through numeric coordinates', () => {
    const point = {x: 50, y: 120};
    assert.deepStrictEqual(schema.parse(point), point);
  });
});
