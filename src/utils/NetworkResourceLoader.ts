// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

export interface UrlAccessPolicy {
  blockedUrlPattern?: readonly string[];
  allowedUrlPattern?: readonly string[];
}

type ReadResource = (url: URL, policy: UrlAccessPolicy) => Promise<string>;

/** Loads HTTP(S) resources for a single DevTools context. */
export class NetworkResourceLoader {
  readonly #read: ReadResource;

  constructor(read: ReadResource) {
    this.#read = read;
  }

  load(url: URL, policy: UrlAccessPolicy): Promise<string> {
    return this.#read(url, policy);
  }
}
