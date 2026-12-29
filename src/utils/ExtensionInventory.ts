// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

export class ExtensionInventory<T> {
  readonly #read: () => Promise<Map<string, T>>;

  constructor(read: () => Promise<Map<string, T>>) {
    this.#read = read;
  }

  list(): Promise<Map<string, T>> {
    return this.#read();
  }

  async get(id: string): Promise<T | undefined> {
    return (await this.list()).get(id);
  }
}
