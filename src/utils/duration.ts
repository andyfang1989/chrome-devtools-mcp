/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {logger} from './logger.js';

// Node's `setTimeout` (2 ** 31 - 1 ms) fires immediately for longer delays.
export const MAX_SET_TIMEOUT_MS = 2_147_483_647;

const UNIT_MS = new Map([
  ['s', 1_000],
  ['m', 60_000],
  ['h', 3_600_000],
]);

/**
 * Parses the duration `value` of the option `name`, such as `90s`, `30m` or
 * `2h`, into milliseconds. Returns `undefined` for other formats, zero, and
 * values above {@link MAX_SET_TIMEOUT_MS}, so each caller decides how to handle
 * an invalid value instead of the parser throwing from inside option parsing.
 */
export function parseDurationMs(
  name: string,
  value: unknown,
): number | undefined {
  const match = typeof value === 'string' ? /^(\d+)([smh])$/.exec(value) : null;
  const unitMs = match ? UNIT_MS.get(match[2]) : undefined;
  if (!match || unitMs === undefined || Number(match[1]) === 0) {
    logger?.(`Ignoring invalid ${name} ${JSON.stringify(value)}`);
    return undefined;
  }
  const ms = Number(match[1]) * unitMs;
  if (ms > MAX_SET_TIMEOUT_MS) {
    logger?.(`Ignoring ${name} ${JSON.stringify(value)} above the timer limit`);
    return undefined;
  }
  return ms;
}
