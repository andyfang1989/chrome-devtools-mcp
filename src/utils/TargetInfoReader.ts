// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import type {Protocol} from '../third_party/browser.js';

type TargetInfo = Protocol.Target.TargetInfo;

/** Reads target metadata for the connected browser. */
export class TargetInfoReader {
  readonly #query: () => Promise<TargetInfo[]>;
  #targets?: TargetInfo[];

  constructor(query: () => Promise<TargetInfo[]>) {
    this.#query = query;
  }

  async read(): Promise<Map<string, TargetInfo>> {
    // The opened pages and page list sections can use the same CDP result.
    this.#targets ??= await this.#query();
    return new Map(this.#targets.map(info => [info.targetId, {...info}]));
  }
}
