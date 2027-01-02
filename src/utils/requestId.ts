// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface RequestHistory<T extends object> {
  find(matches: (request: T) => boolean): T | undefined;
  getIdForResource(request: T): number;
}

/** Resolve a DevTools protocol request ID to the collector's stable ID. */
export function resolveRequestId<T extends object>(
  history: RequestHistory<T>,
  cdpRequestId: string,
): number | undefined {
  const request = history.find(
    item => 'id' in item && item.id === cdpRequestId,
  );
  return request ? history.getIdForResource(request) : undefined;
}
