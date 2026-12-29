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

/**
 * What kind of failure this is, from the agent's point of view:
 * - `transient`: a timeout or dropped connection; retrying the same call is
 *   reasonable.
 * - `dependency`: the browser or its environment is unavailable; retrying
 *   as-is will not help until the environment is fixed.
 * - `input`: the request itself was malformed; the arguments must change
 *   before a retry can succeed.
 * - `bug`: an internal/programming error; retrying is pointless and it should
 *   be reported.
 * - `unknown`: not enough signal to classify.
 */
export type ErrorCategory =
  'transient' | 'dependency' | 'input' | 'bug' | 'unknown';

export interface ErrorAdvice {
  category: ErrorCategory;
  /** Whether retrying the identical call could plausibly succeed. */
  retryable: boolean;
  /** One line telling the agent what to do next; empty when unknown. */
  nextStep: string;
}

const TRANSIENT_CODES = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'ECONNABORTED',
  'ETIMEDOUT',
  'EPIPE',
  'ENETUNREACH',
  'ENETDOWN',
  'EHOSTUNREACH',
  'EAI_AGAIN',
]);
const DEPENDENCY_CODES = new Set(['EPERM', 'EACCES']);

function errorSignals(err: unknown): {
  names: Set<string>;
  codes: Set<string>;
  text: string;
} {
  const chain: unknown[] = [];
  collectErrorChain(err, new Set<object>(), chain);
  const names = new Set<string>();
  const codes = new Set<string>();
  const messages: string[] = [];
  for (const node of chain) {
    if (node instanceof Error) {
      names.add(node.name);
      const ctor = (node as {constructor?: {name?: string}}).constructor;
      if (ctor?.name) {
        names.add(ctor.name);
      }
    }
    if (
      typeof node === 'object' &&
      node !== null &&
      'code' in node &&
      typeof (node as {code: unknown}).code === 'string'
    ) {
      codes.add((node as {code: string}).code);
    }
    const message = messageOf(node);
    if (message !== undefined) {
      messages.push(message);
    }
  }
  return {names, codes, text: messages.join('\n').toLowerCase()};
}

/**
 * Best-effort classification so the caller can tell the agent what to do next.
 * Driven by error types and OS error codes first, with a few well-known CDP
 * phrases as a fallback; deliberately returns `unknown` rather than guessing.
 */
export function classifyError(err: unknown): ErrorAdvice {
  const {names, codes, text} = errorSignals(err);
  const hasCode = (set: Set<string>): boolean => {
    for (const code of codes) {
      if (set.has(code)) {
        return true;
      }
    }
    return false;
  };
  const includes = (...needles: string[]): boolean =>
    needles.some(needle => text.includes(needle));

  if (
    names.has('TimeoutError') ||
    hasCode(TRANSIENT_CODES) ||
    includes(
      'timed out',
      'target closed',
      'session closed',
      'frame was detached',
      'socket hang up',
      'websocket is not open',
      'connection closed',
    )
  ) {
    return {
      category: 'transient',
      retryable: true,
      nextStep:
        'Hint: this looks like a transient failure and is usually safe to ' +
        'retry. Wait briefly, then retry the same call.',
    };
  }

  if (
    hasCode(DEPENDENCY_CODES) ||
    includes(
      'could not connect to chrome',
      'devtoolsactiveport',
      'browser has disconnected',
      'chrome is running',
      'remote debugging',
    )
  ) {
    return {
      category: 'dependency',
      retryable: false,
      nextStep:
        'Hint: the browser or its environment is unavailable. Make sure ' +
        'Chrome is running and reachable before retrying; repeating the call ' +
        'unchanged will not help.',
    };
  }

  if (names.has('SyntaxError') || includes('is not a valid', 'invalid ')) {
    return {
      category: 'input',
      retryable: false,
      nextStep:
        'Hint: the request arguments appear invalid. Correct the inputs ' +
        'before retrying; the same call will fail again.',
    };
  }

  if (
    names.has('AssertionError') ||
    names.has('RangeError') ||
    names.has('ReferenceError') ||
    includes('assertion failed')
  ) {
    return {
      category: 'bug',
      retryable: false,
      nextStep:
        'Hint: this appears to be an internal error. Stop and report it; ' +
        'retrying is unlikely to help.',
    };
  }

  return {category: 'unknown', retryable: false, nextStep: ''};
}

/**
 * The normalized error message plus, when the failure can be classified, a
 * single line telling the agent what to do next. Unclassifiable errors are
 * returned unchanged so existing diagnostics are preserved verbatim.
 */
export function getActionableErrorMessage(err: unknown): string {
  const message = getErrorMessage(err);
  const {category, nextStep} = classifyError(err);
  if (category === 'unknown' || !nextStep) {
    return message;
  }
  return message ? `${message}\n${nextStep}` : nextStep;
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
