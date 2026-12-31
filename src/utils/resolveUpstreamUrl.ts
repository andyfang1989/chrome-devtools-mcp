// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {fetchWithValidatedRedirects} from './network.js';

export async function resolveUpstreamUrl(
  url: URL,
  options: Parameters<typeof fetchWithValidatedRedirects>[1],
): Promise<{status: number; headers: Headers; body: Uint8Array}> {
  const response = await fetchWithValidatedRedirects(url, options);
  return {
    status: response.status,
    headers: response.headers,
    body: new Uint8Array(await response.arrayBuffer()),
  };
}
