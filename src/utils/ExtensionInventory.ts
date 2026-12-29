// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

export class ExtensionInventory<T> {
  readonly #read: () => Promise<Map<string, T>>;
  #snapshot?: ReadonlyMap<string, T>;

  constructor(read: () => Promise<Map<string, T>>) {
    this.#read = read;
  }

  async list(): Promise<Map<string, T>> {
    if (!this.#snapshot) {
      this.#snapshot = new Map(await this.#read());
    }
    return new Map(this.#snapshot);
  }

  async get(id: string): Promise<T | undefined> {
    // Actions need the current browser handle for this ID.
    return (await this.#read()).get(id);
  }
}
