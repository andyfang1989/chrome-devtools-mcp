// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

/** Returns a source for each requested logpoint, in request order. */
export async function resolveScriptUrls<T>(
  urls: readonly string[],
  lookup: (url: string) => Promise<T>,
): Promise<T[]> {
  // A reload can replace a source while another script's map is loading.
  // Share the same lookup for all occurrences of a URL in this batch.
  const lookups = new Map<string, Promise<T>>();
  const requests = urls.map(url => {
    let request = lookups.get(url);
    if (!request) {
      request = lookup(url);
      lookups.set(url, request);
    }
    return request;
  });

  // Wait for every lookup so one URL's failure can't leave another's
  // rejection unhandled. Report the first failure in the order the user
  // supplied, and since this runs before any breakpoint changes, a failure
  // leaves existing breakpoints untouched.
  const settled = await Promise.allSettled(requests);
  const sources: T[] = [];
  for (const result of settled) {
    if (result.status === 'rejected') {
      throw result.reason;
    }
    sources.push(result.value);
  }
  return sources;
}
