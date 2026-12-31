// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface NodeIndexSource {
  nodeIndexForId(id: number): Promise<number | undefined>;
}

/** Resolves object IDs for one loaded heap snapshot. */
export class HeapNodeLookup {
  readonly #source: NodeIndexSource;

  constructor(source: NodeIndexSource) {
    this.#source = source;
  }

  async requireIndex(id: number): Promise<number> {
    const index = await this.#source.nodeIndexForId(id);
    if (index === undefined) {
      throw new Error(`Node with ID ${id} not found`);
    }
    return index;
  }
}
