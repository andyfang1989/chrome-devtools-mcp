/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {describe, it} from 'node:test';

import {raceWithSignal} from '../../src/utils/raceWithSignal.js';

describe('raceWithSignal', () => {
  it('returns the result and removes the abort listener', async () => {
    const controller = new AbortController();
    assert.strictEqual(
      await raceWithSignal(Promise.resolve(42), controller.signal),
      42,
    );
    assert.deepStrictEqual(getEventListeners(controller.signal, 'abort'), []);
  });

  it('propagates rejection and removes the abort listener', async () => {
    const controller = new AbortController();
    const error = new Error('operation failed');
    await assert.rejects(
      raceWithSignal(Promise.reject(error), controller.signal),
      reason => reason === error,
    );
    assert.deepStrictEqual(getEventListeners(controller.signal, 'abort'), []);
  });

  it('leaves a delivered result with the caller when aborted later', async () => {
    const controller = new AbortController();
    const released: string[] = [];
    const result = await raceWithSignal(
      Promise.resolve('element'),
      controller.signal,
      value => {
        released.push(value);
      },
    );
    controller.abort();
    await new Promise(resolve => setImmediate(resolve));
    assert.strictEqual(result, 'element');
    assert.deepStrictEqual(released, []);
  });

  for (const alreadyAborted of [false, true]) {
    it(`releases a result delivered after cancellation (alreadyAborted=${alreadyAborted})`, async () => {
      const controller = new AbortController();
      const operation = Promise.withResolvers<string>();
      const released: string[] = [];
      if (alreadyAborted) {
        controller.abort('interrupted');
      }
      const result = raceWithSignal(
        operation.promise,
        controller.signal,
        value => {
          released.push(value);
        },
      );
      controller.abort('interrupted');
      await assert.rejects(result, reason => reason === 'interrupted');
      operation.resolve('element');
      await new Promise(resolve => setImmediate(resolve));
      assert.deepStrictEqual(released, ['element']);
    });

    it(`preserves cancellation and observes late rejection (alreadyAborted=${alreadyAborted})`, async () => {
      const controller = new AbortController();
      const operation = Promise.withResolvers<void>();
      if (alreadyAborted) {
        controller.abort('request cancelled');
      }
      const result = raceWithSignal(operation.promise, controller.signal);
      controller.abort('request cancelled');
      await assert.rejects(result, reason => reason === 'request cancelled');
      assert.deepStrictEqual(getEventListeners(controller.signal, 'abort'), []);
      operation.reject(new Error('late failure'));
    });
  }
});
