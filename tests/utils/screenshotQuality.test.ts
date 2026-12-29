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
});
