/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

export function raceWithSignal<T>(
  promise: Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  const result = Promise.withResolvers<T>();
  const onAbort = (): void => result.reject(signal.reason);
  if (signal.aborted) {
    onAbort();
  } else {
    signal.addEventListener('abort', onAbort, {once: true});
  }

  function finish<U>(settle: (value: U) => void) {
    return (value: U): void => {
      signal.removeEventListener('abort', onAbort);
      settle(value);
    };
  }

  Promise.resolve(promise).then(finish(result.resolve), finish(result.reject));
  return result.promise;
}
