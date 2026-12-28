// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {zod} from '../third_party/index.js';

export const clickCoordinates: {
  x: zod.ZodType<number>;
  y: zod.ZodType<number>;
} = {
  x: zod.number().describe('The x coordinate'),
  y: zod.number().describe('The y coordinate'),
};
