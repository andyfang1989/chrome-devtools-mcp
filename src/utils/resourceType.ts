/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {HTTPRequest, ResourceType} from '../third_party/browser.js';

type FilterableRequest = Pick<
  HTTPRequest,
  'resourceType' | 'method' | 'headers'
>;

/**
 * The resource type a request is filtered by. Chrome reports CORS preflights
 * and `<link rel=prefetch>` requests as `Other`, so `resourceTypes: ['preflight']`
 * and `['prefetch']` could never match. Those two are recognised from the
 * headers Chrome sends with them; every other type is Chrome's own.
 */
export function getFilterableResourceType(
  request: FilterableRequest,
): ResourceType {
  const type = request.resourceType();
  return type === 'other' ? (inferResourceType(request) ?? type) : type;
}

function inferResourceType(
  request: FilterableRequest,
): ResourceType | undefined {
  const headers = request.headers();
  if (
    request.method() === 'OPTIONS' &&
    headers['access-control-request-method'] !== undefined
  ) {
    return 'preflight';
  }
  const purpose = headers['sec-purpose']?.toLowerCase();
  if (purpose === 'prefetch') {
    return 'prefetch';
  }
  return undefined;
}
