// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {redactUrlForLogging} from './logger.js';
import {fetchWithValidatedRedirects} from './network.js';
import {raceWithTimeout} from './raceWithTimeout.js';

const UPSTREAM_TIMEOUT_MS = 10_000;

export async function resolveUpstreamUrl(
  url: URL,
  options: Parameters<typeof fetchWithValidatedRedirects>[1],
): Promise<{status: number; headers: Headers; body: Uint8Array}> {
  // Redirects share the original request's time budget.
  const response = await raceWithTimeout(
    fetchWithValidatedRedirects(url, options),
    {
      timeoutMs: UPSTREAM_TIMEOUT_MS,
      createError: () =>
        new Error(
          `Timed out after ${UPSTREAM_TIMEOUT_MS}ms resolving upstream URL ${redactUrlForLogging(url.href)}`,
        ),
    },
  );
  return {
    status: response.status,
    headers: response.headers,
    body: new Uint8Array(await response.arrayBuffer()),
  };
}
