// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {zod} from '../third_party/index.js';

export const screenshotQualitySchema: zod.ZodOptional<zod.ZodNumber> = zod
  .number()
  .positive()
  .max(100)
  // Keep the JSON schema numeric for clients generated from the tool definition.
  .refine(Number.isInteger, 'Screenshot quality must be a whole number.')
  .optional()
  .describe(
    'Compression quality for JPEG and WebP formats (0-100). Higher values mean better quality but larger file sizes. Ignored for PNG format.',
  );
