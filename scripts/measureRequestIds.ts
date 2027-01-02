// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import assert from 'node:assert/strict';

import {resolveRequestId} from '../src/utils/requestId.js';

function measure(label: string, selections: number[]): void {
  const requests = Array.from({length: 1000}, (_, index) => ({
    id: `frame.${index}`,
    stableId: index + 1,
  }));
  type Request = (typeof requests)[number];
  let comparisons = 0;
  const history = {
    getData: () => requests,
    find(matches: (item: Request) => boolean) {
      return requests.find(item => {
        comparisons++;
        return matches(item);
      });
    },
    getIdForResource: (item: Request) => item.stableId,
  };
  for (const position of selections) {
    const entry = requests[position];
    assert.equal(resolveRequestId(history, entry.id), entry.stableId);
  }
  console.log(
    `${label} — ${selections.length} lookups, ${comparisons} comparisons`,
  );
}

measure(
  'Repeated selection',
  Array.from({length: 20}, () => 999),
);
measure(
  'Four recurring IDs',
  Array.from({length: 20}, (_, i) => 996 + (i % 4)),
);
measure(
  'Distinct IDs',
  Array.from({length: 20}, (_, i) => 980 + i),
);
