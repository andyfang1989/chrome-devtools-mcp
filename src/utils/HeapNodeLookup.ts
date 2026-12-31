// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface NodeIndexSource {
  nodeIndexForId(id: number): Promise<number | undefined>;
}

/** Resolves object IDs for one loaded heap snapshot. */
export class HeapNodeLookup {
  readonly #source: NodeIndexSource;
  // Indices are stable for the lifetime of this loaded snapshot. Keep only
  // the last successful lookup for follow-up inspections of the same object.
  #last?: {id: number; index: number};

  constructor(source: NodeIndexSource) {
    this.#source = source;
  }

  async requireIndex(id: number): Promise<number> {
    if (this.#last?.id === id) {
      return this.#last.index;
    }
    const index = await this.#source.nodeIndexForId(id);
    if (index === undefined) {
      throw new Error(`Node with ID ${id} not found`);
    }
    this.#last = {id, index};
    return index;
  }
}
