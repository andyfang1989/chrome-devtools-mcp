/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert';
import {describe, it} from 'node:test';

import type {ResourceType} from '../../src/third_party/browser.js';
import {getFilterableResourceType} from '../../src/utils/resourceType.js';

function getMockRequest(options: {
  resourceType: ResourceType;
  method?: string;
  headers?: Record<string, string>;
}) {
  return {
    resourceType: () => options.resourceType,
    method: () => options.method ?? 'GET',
    headers: () => options.headers ?? {},
  };
}

describe('getFilterableResourceType', () => {
  it('keeps the type Chrome reported', () => {
    assert.strictEqual(
      getFilterableResourceType(getMockRequest({resourceType: 'fetch'})),
      'fetch',
    );
  });

  it('recognises a CORS preflight reported as other', () => {
    const request = getMockRequest({
      method: 'OPTIONS',
      resourceType: 'other',
      headers: {'access-control-request-method': 'PUT'},
    });
    assert.strictEqual(getFilterableResourceType(request), 'preflight');
  });

  it('keeps a plain OPTIONS request as other', () => {
    const request = getMockRequest({
      method: 'OPTIONS',
      resourceType: 'other',
      headers: {},
    });
    assert.strictEqual(getFilterableResourceType(request), 'other');
  });

  it('recognises a prefetch reported as other', () => {
    const request = getMockRequest({
      resourceType: 'other',
      headers: {'sec-purpose': 'prefetch'},
    });
    assert.strictEqual(getFilterableResourceType(request), 'prefetch');
  });

  it('recognises a mixed-case prefetch purpose', () => {
    const request = getMockRequest({
      resourceType: 'other',
      headers: {'sec-purpose': 'Prefetch'},
    });
    assert.strictEqual(getFilterableResourceType(request), 'prefetch');
  });

  it('prefers an explicit browser type over a header hint', () => {
    const request = getMockRequest({
      resourceType: 'fetch',
      headers: {'sec-purpose': 'prefetch'},
    });
    assert.strictEqual(getFilterableResourceType(request), 'fetch');
  });

  it('keeps an unrelated other request as other', () => {
    const request = getMockRequest({resourceType: 'other', headers: {}});
    assert.strictEqual(getFilterableResourceType(request), 'other');
  });
});
