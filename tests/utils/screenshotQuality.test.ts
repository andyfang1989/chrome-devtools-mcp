// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {screenshotQualitySchema} from '../../src/utils/screenshotQuality.js';

describe('take_screenshot quality', () => {
  it('leaves omitted values unset and preserves a caller override', () => {
    assert.equal(screenshotQualitySchema.parse(undefined), undefined);
    assert.equal(screenshotQualitySchema.parse(75), 75);
  });

  it('rejects fractional quality before taking a screenshot', () => {
    const result = screenshotQualitySchema.safeParse(82.5);
    assert.ok(!result.success);
    assert.match(result.error.issues[0].message, /whole number/);
  });

  it('rejects out-of-range values and numeric strings', () => {
    for (const quality of [-10, 120, '75']) {
      assert.equal(screenshotQualitySchema.safeParse(quality).success, false);
    }
  });

  it('accepts the inclusive 0 boundary (including -0)', () => {
    assert.equal(screenshotQualitySchema.parse(0), 0);
    assert.equal(screenshotQualitySchema.safeParse(-0).success, true);
    assert.equal(screenshotQualitySchema.parse(100), 100);
  });
});
