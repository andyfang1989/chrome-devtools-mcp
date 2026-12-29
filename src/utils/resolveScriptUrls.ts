// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

/** Returns a source for each requested logpoint, in request order. */
export async function resolveScriptUrls<T>(
  urls: readonly string[],
  lookup: (url: string) => Promise<T>,
): Promise<T[]> {
  const sources: T[] = [];
  for (const url of urls) {
    sources.push(await lookup(url));
  }
  return sources;
}
