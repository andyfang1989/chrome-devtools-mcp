/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import os from 'node:os';
import process from 'node:process';

import {logger} from './logger.js';

type PermissionErrorCode = 'EPERM' | 'EACCES';

function isErrnoPermissionError(
  error: unknown,
): error is {code: PermissionErrorCode} {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error.code === 'EPERM' || error.code === 'EACCES')
  );
}

function isPuppeteerActivePortPermissionError(
  error: unknown,
): error is Error & {cause: {code: PermissionErrorCode}} {
  return (
    error instanceof Error &&
    error.message.startsWith('Could not read DevToolsActivePort for ') &&
    isErrnoPermissionError(error.cause)
  );
}

export function devToolsActivePortPermissionError(
  error: unknown,
  userDataDir?: string,
): Error | undefined {
  let code: PermissionErrorCode | undefined;
  if (userDataDir !== undefined) {
    if (error instanceof Error && isErrnoPermissionError(error)) {
      code = error.code;
    }
  } else if (isPuppeteerActivePortPermissionError(error)) {
    code = error.cause.code;
  }
  if (!code) {
    return undefined;
  }
  const prefix =
    userDataDir !== undefined
      ? `Could not connect to Chrome in ${userDataDir}`
      : 'Could not connect to Chrome';
  const hint =
    os.platform() === 'darwin' && code === 'EPERM'
      ? 'macOS blocked reading DevToolsActivePort. Grant the host ' +
        'application (such as your terminal or IDE) access to Google Chrome ' +
        'in System Settings > Privacy & Security > Files & Folders, then ' +
        'try again.'
      : 'reading DevToolsActivePort was denied by file permissions. Check ' +
        'that the current user can read the Chrome profile directory, then ' +
        'try again.';
  return new Error(`${prefix}: ${hint}`, {
    cause: error,
  });
}

/**
 * A rejection may hide its real explanation below layers of wrapping. Node
 * errors chain through `cause`, `AggregateError` fans out through `errors`,
 * and some libraries nest the original failure under an `error` property or
 * attach a non-Error (a string or a `{message}` object) as the cause. This
 * walks all of those links, outermost first, visiting each parent before its
 * children and skipping anything already seen so circular chains terminate.
 */
function collectErrorChain(
  value: unknown,
  seen: Set<object>,
  out: unknown[],
): void {
  if (value === undefined || value === null) {
    return;
  }
  if (typeof value === 'object') {
    if (seen.has(value)) {
      return;
    }
    seen.add(value);
  }
  out.push(value);
  for (const child of errorChainChildren(value)) {
    collectErrorChain(child, seen, out);
  }
}

function errorChainChildren(value: unknown): unknown[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const children: unknown[] = [];
  if (value instanceof AggregateError && Array.isArray(value.errors)) {
    children.push(...value.errors);
  }
  if ('cause' in value) {
    children.push((value as {cause: unknown}).cause);
  }
  if ('error' in value) {
    children.push((value as {error: unknown}).error);
  }
  return children;
}

/**
 * The human-readable message carried by a node in the chain, if any. Empty
 * strings count as "no message" so an empty wrapper is skipped in favour of
 * whatever it wraps.
 */
function messageOf(value: unknown): string | undefined {
  if (value instanceof Error) {
    return value.message || undefined;
  }
  if (typeof value === 'string') {
    return value || undefined;
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof (value as {message: unknown}).message === 'string'
  ) {
    return (value as {message: string}).message || undefined;
  }
  return undefined;
}

/**
 * The first useful explanation in the chain: the outermost node that actually
 * carries a message, preferring the context a caller added over the raw inner
 * failure. Returns the Error that holds it when there is one, so typed errors
 * and their identity survive.
 */
function diagnosticOf(err: unknown): {
  message: string | undefined;
  error: Error | undefined;
} {
  const chain: unknown[] = [];
  collectErrorChain(err, new Set<object>(), chain);
  for (const node of chain) {
    const message = messageOf(node);
    if (message !== undefined) {
      return {message, error: node instanceof Error ? node : undefined};
    }
  }
  return {message: undefined, error: undefined};
}

export function toError(err: unknown): Error {
  const {message, error} = diagnosticOf(err);
  if (error) {
    return error;
  }
  if (message !== undefined) {
    return new Error(message);
  }
  return err instanceof Error ? err : new Error(String(err));
}

export function getErrorMessage(err: unknown): string {
  const {message} = diagnosticOf(err);
  if (message !== undefined) {
    return message;
  }
  return err instanceof Error ? err.message : String(err);
}

/** At most this many `Caused by:` lines, so a deep chain can't run away. */
const MAX_CAUSE_LINES = 3;

/**
 * A single, human-readable string for the whole failure: the primary message
 * followed by any distinct causes as `Caused by:` lines. Duplicate and
 * already-included messages are dropped (so a wrapper that repeats its cause,
 * or an AggregateError of identical failures, collapses to one line), and the
 * tail is capped. Use this for error output shown to a caller; use
 * getErrorMessage for a terse single-line summary.
 */
export function formatError(err: unknown): string {
  const chain: unknown[] = [];
  collectErrorChain(err, new Set<object>(), chain);

  const messages: string[] = [];
  for (const node of chain) {
    const message = messageOf(node);
    if (message === undefined) {
      continue;
    }
    // Skip anything an already-kept line already contains.
    if (messages.some(kept => kept.includes(message))) {
      continue;
    }
    messages.push(message);
  }

  if (messages.length === 0) {
    return getErrorMessage(err);
  }

  const [summary, ...causes] = messages;
  if (causes.length === 0) {
    return summary;
  }
  const tail = causes
    .slice(0, MAX_CAUSE_LINES)
    .map(cause => `Caused by: ${cause}`)
    .join('\n');
  return `${summary}\n${tail}`;
}

export function setupUnhandledRejectionHandler(onCrash: () => void): void {
  process.on('unhandledRejection', (reason, promise) => {
    logger?.('Unhandled promise rejection:', promise, reason);
    console.error('Unhandled promise rejection:', reason);

    if (process.env['CHROME_DEVTOOLS_MCP_CRASH_ON_UNCAUGHT'] === 'true') {
      onCrash();
    }
  });
}
