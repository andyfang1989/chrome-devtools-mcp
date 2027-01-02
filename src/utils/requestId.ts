// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface RequestHistory<T extends object> {
  getData(): readonly T[];
  find(matches: (request: T) => boolean): T | undefined;
  getIdForResource(request: T): number;
}

const MAX_CACHED_IDS = 32;
// The collector starts a new request array on each main-frame navigation.
const idsByNavigation = new WeakMap<readonly object[], Map<string, number>>();

/** Resolve a DevTools protocol request ID to the collector's stable ID. */
export function resolveRequestId<T extends object>(
  history: RequestHistory<T>,
  cdpRequestId: string,
): number | undefined {
  const current = history.getData();
  let ids = idsByNavigation.get(current);
  if (!ids) {
    ids = new Map();
    idsByNavigation.set(current, ids);
  }

  const cached = ids.get(cdpRequestId);
  if (cached !== undefined) {
    return cached;
  }

  const request = history.find(
    item => 'id' in item && item.id === cdpRequestId,
  );
  if (!request) {
    return undefined;
  }

  const stableId = history.getIdForResource(request);
  if (ids.size >= MAX_CACHED_IDS) {
    ids.clear();
  }
  ids.set(cdpRequestId, stableId);
  return stableId;
}
