// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {zod} from '../third_party/index.js';

// Some vision clients serialize CSS pixel positions as strings. Keep the
// advertised input numeric so the generated CLI still takes two numbers.
const coordinate = zod.coerce
  .number({error: 'Expected a numeric CSS pixel coordinate.'})
  .nonnegative('Coordinates cannot be negative.');

export const clickCoordinates: {
  x: zod.ZodType<number>;
  y: zod.ZodType<number>;
} = {
  x: coordinate.describe('The x coordinate'),
  y: coordinate.describe('The y coordinate'),
};
