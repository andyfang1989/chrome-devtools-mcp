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
  // A config reload replaces the policy snapshot. A request under the new
  // rules must go through URL validation again, even for the same resource.
  readonly #pending = new WeakMap<
    UrlAccessPolicy,
    Map<string, Promise<string>>
  >();

  constructor(read: ReadResource) {
    this.#read = read;
  }

  load(url: URL, policy: UrlAccessPolicy): Promise<string> {
    let requests = this.#pending.get(policy);
    if (!requests) {
      requests = new Map<string, Promise<string>>();
      this.#pending.set(policy, requests);
    }

    const key = url.href;
    const pending = requests.get(key);
    if (pending) {
      return pending;
    }

    const request = this.#read(url, policy);
    requests.set(key, request);
    void request.finally(() => {
      requests.delete(key);
    });
    return request;
  }
}
