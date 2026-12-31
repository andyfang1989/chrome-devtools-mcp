// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

/** Collects preserved events from the newest-first navigation history. */
export function collectPreservedData<T>(
  navigations: readonly (readonly T[])[],
): T[] {
  return navigations.flat().reverse();
}
