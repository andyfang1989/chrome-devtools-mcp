// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {
  createIdGenerator,
  stableIdSymbol,
  type WithSymbolId,
} from '../utils/id.js';

/**
 * Stores items per extension id with stable ids, keeping at most `maxItems`
 * per extension. `onEvicted` receives each item that the limit removes.
 */
export class ExtensionItemStore<T extends object> {
  #storage = new Map<string, Array<WithSymbolId<T>>>();
  readonly #indexes = new WeakMap<
    Array<WithSymbolId<T>>,
    Map<number, WithSymbolId<T>>
  >();
  #maxItems: number;
  #onEvicted?: (item: WithSymbolId<T>) => void;
  #idGenerator = createIdGenerator();

  constructor(maxItems: number, onEvicted?: (item: WithSymbolId<T>) => void) {
    this.#maxItems = maxItems;
    this.#onEvicted = onEvicted;
  }

  addLog(extensionId: string, log: T): void {
    const logs = this.#storage.get(extensionId) ?? [];
    const withId: WithSymbolId<T> = Object.assign(log, {
      [stableIdSymbol]: this.#idGenerator(),
    });
    logs.push(withId);
    if (logs.length > this.#maxItems) {
      const evicted = logs.shift();
      if (evicted) {
        this.#onEvicted?.(evicted);
      }
    }
    this.#storage.set(extensionId, logs);
  }

  getData(extensionId: string): Array<WithSymbolId<T>> {
    return this.#storage.get(extensionId) ?? [];
  }

  getById(extensionId: string, stableId: number): WithSymbolId<T> {
    const logs = this.#storage.get(extensionId);
    if (!logs) {
      throw new Error(`No items found for extension ${extensionId}.`);
    }
    // Build the index only for extensions that receive detail requests.
    let index = this.#indexes.get(logs);
    if (!index || index.size !== logs.length) {
      index = new Map();
      for (const log of logs) {
        const id = log[stableIdSymbol];
        if (id !== undefined) {
          index.set(id, log);
        }
      }
      this.#indexes.set(logs, index);
    }
    const item = index.get(stableId);
    if (item) {
      return item;
    }
    throw new Error(`Item ${stableId} not found for extension ${extensionId}.`);
  }

  find(
    extensionId: string,
    filter: (item: WithSymbolId<T>) => boolean,
  ): WithSymbolId<T> | undefined {
    const logs = this.#storage.get(extensionId);
    if (!logs) {
      return undefined;
    }
    return logs.find(filter);
  }

  clearLogs(extensionId: string): void {
    this.#storage.delete(extensionId);
  }
}
