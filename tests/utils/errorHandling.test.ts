/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert';
import os from 'node:os';
import process from 'node:process';
import {afterEach, beforeEach, describe, it, mock} from 'node:test';
import sinon from 'sinon';

import {
  devToolsActivePortPermissionError,
  formatError,
  getErrorMessage,
  setupUnhandledRejectionHandler,
  toError,
} from '../../src/utils/errorHandling.js';

describe('getErrorMessage', () => {
  it('returns the message for Error instances', () => {
    assert.strictEqual(getErrorMessage(new Error('boom')), 'boom');
  });

  it('converts non-Error values to strings', () => {
    assert.strictEqual(getErrorMessage('string error'), 'string error');
  });
});

describe('error normalization', () => {
  it('keeps a typed failure intact', () => {
    const failure = new TypeError('Invalid argument');
    assert.strictEqual(toError(failure), failure);
    assert.strictEqual(getErrorMessage(failure), 'Invalid argument');
  });

  it('recovers a diagnostic from nested empty wrappers', () => {
    const failure = new Error('Connection refused');
    const wrapped = new Error('', {cause: new Error('', {cause: failure})});
    assert.strictEqual(toError(wrapped), failure);
    assert.strictEqual(getErrorMessage(wrapped), 'Connection refused');
  });

  it('handles circular causes with no message', () => {
    const error = new Error();
    error.cause = new Error('', {cause: error});
    assert.strictEqual(toError(error), error);
    assert.strictEqual(getErrorMessage(error), '');
  });

  it('preserves the text of primitive rejections', () => {
    for (const value of [0, false, null, undefined, 'failed']) {
      assert.strictEqual(toError(value).message, String(value));
      assert.strictEqual(getErrorMessage(value), String(value));
    }
  });

  it('surfaces the outermost explanation when several layers have one', () => {
    const wrapped = new Error('Could not take screenshot', {
      cause: new Error('Node is detached from document'),
    });
    assert.strictEqual(getErrorMessage(wrapped), 'Could not take screenshot');
    assert.strictEqual(toError(wrapped), wrapped);
  });

  it('recovers the message held in an AggregateError', () => {
    const inner = new Error('connect ECONNREFUSED 127.0.0.1:9222');
    const aggregate = new AggregateError([inner], '');
    assert.strictEqual(
      getErrorMessage(aggregate),
      'connect ECONNREFUSED 127.0.0.1:9222',
    );
    assert.strictEqual(toError(aggregate), inner);
  });

  it('recovers a message from a non-Error cause', () => {
    assert.strictEqual(
      getErrorMessage(new Error('', {cause: 'Connection refused'})),
      'Connection refused',
    );
    assert.strictEqual(
      getErrorMessage(
        new Error('', {cause: {message: 'Target closed', code: 'ERR'}}),
      ),
      'Target closed',
    );
  });

  it('recovers a message nested under an error wrapper property', () => {
    const wrapped = new Error('', {cause: {error: new Error('ENOENT')}});
    assert.strictEqual(getErrorMessage(wrapped), 'ENOENT');
  });

  it('terminates on circular chains that do carry a message', () => {
    const a = new Error('first');
    const b = new Error('second');
    a.cause = b;
    b.cause = a;
    assert.strictEqual(getErrorMessage(a), 'first');
  });
});

describe('formatError', () => {
  it('returns a lone message unchanged', () => {
    assert.strictEqual(
      formatError(new Error('Navigation failed')),
      'Navigation failed',
    );
  });

  it('keeps the headline and its distinct cause', () => {
    const err = new Error('Could not take screenshot', {
      cause: new Error('Node is detached from document'),
    });
    assert.strictEqual(
      formatError(err),
      'Could not take screenshot\nCaused by: Node is detached from document',
    );
  });

  it('drops a cause already covered by the headline', () => {
    const err = new Error('Boom', {cause: new Error('Boom')});
    assert.strictEqual(formatError(err), 'Boom');
  });

  it('collapses an AggregateError of identical failures to one line', () => {
    const aggregate = new AggregateError(
      [new Error('connect ECONNREFUSED'), new Error('connect ECONNREFUSED')],
      'Could not connect to Chrome',
    );
    assert.strictEqual(
      formatError(aggregate),
      'Could not connect to Chrome\nCaused by: connect ECONNREFUSED',
    );
  });

  it('caps the number of cause lines', () => {
    const err = new Error('top', {
      cause: new Error('c1', {
        cause: new Error('c2', {
          cause: new Error('c3', {cause: new Error('c4')}),
        }),
      }),
    });
    assert.strictEqual(
      formatError(err),
      'top\nCaused by: c1\nCaused by: c2\nCaused by: c3',
    );
  });
});

describe('setupUnhandledRejectionHandler', () => {
  let originalEnvValue: string | undefined;

  beforeEach(() => {
    originalEnvValue = process.env['CHROME_DEVTOOLS_MCP_CRASH_ON_UNCAUGHT'];
    delete process.env['CHROME_DEVTOOLS_MCP_CRASH_ON_UNCAUGHT'];
  });

  afterEach(() => {
    mock.restoreAll();
    if (originalEnvValue === undefined) {
      delete process.env['CHROME_DEVTOOLS_MCP_CRASH_ON_UNCAUGHT'];
    } else {
      process.env['CHROME_DEVTOOLS_MCP_CRASH_ON_UNCAUGHT'] = originalEnvValue;
    }
  });

  it('crashes and logs if CHROME_DEVTOOLS_MCP_CRASH_ON_UNCAUGHT is true', () => {
    process.env['CHROME_DEVTOOLS_MCP_CRASH_ON_UNCAUGHT'] = 'true';
    const onCrash = mock.fn();
    const consoleError = mock.method(console, 'error', () => undefined);

    // Stub process.on to capture the handler
    const processOn = mock.method(process, 'on', () => process);

    setupUnhandledRejectionHandler(onCrash);

    assert.strictEqual(processOn.mock.calls.length, 1);
    assert.strictEqual(
      processOn.mock.calls[0].arguments[0],
      'unhandledRejection',
    );

    const handler = processOn.mock.calls[0].arguments[1] as (
      reason: unknown,
      promise: Promise<unknown>,
    ) => void;

    const reason = new Error('Test error');
    handler(reason, Promise.resolve());

    assert.strictEqual(consoleError.mock.calls.length, 1);
    assert.strictEqual(
      consoleError.mock.calls[0].arguments[0],
      'Unhandled promise rejection:',
    );
    assert.strictEqual(consoleError.mock.calls[0].arguments[1], reason);

    assert.strictEqual(onCrash.mock.calls.length, 1);
  });

  it('logs and swallows other errors', () => {
    const onCrash = mock.fn();
    const consoleError = mock.method(console, 'error', () => undefined);
    const processOn = mock.method(process, 'on', () => process);

    setupUnhandledRejectionHandler(onCrash);

    const handler = processOn.mock.calls[0].arguments[1] as (
      reason: unknown,
      promise: Promise<unknown>,
    ) => void;

    const reason = new TypeError('Test type error');
    handler(reason, Promise.resolve());

    assert.strictEqual(consoleError.mock.calls.length, 1);
    assert.strictEqual(
      consoleError.mock.calls[0].arguments[0],
      'Unhandled promise rejection:',
    );
    assert.strictEqual(consoleError.mock.calls[0].arguments[1], reason);

    assert.strictEqual(onCrash.mock.calls.length, 0);
  });
});

describe('devToolsActivePortPermissionError', () => {
  it('formats permission errors and ignores missing files or unrelated socket errors', () => {
    sinon.stub(os, 'platform').returns('darwin');
    const epermError = Object.assign(
      new Error('EPERM: operation not permitted'),
      {code: 'EPERM'},
    );
    const puppeteerPermissionError = new Error(
      'Could not read DevToolsActivePort for chrome at /Users/test/DevToolsActivePort: permission denied',
      {cause: epermError},
    );
    const formatted = devToolsActivePortPermissionError(
      puppeteerPermissionError,
    );
    assert.ok(formatted);
    assert.strictEqual(
      formatted.message,
      'Could not connect to Chrome: macOS blocked reading DevToolsActivePort. Grant the host application (such as your terminal or IDE) access to Google Chrome in System Settings > Privacy & Security > Files & Folders, then try again.',
    );
    assert.strictEqual(formatted.cause, puppeteerPermissionError);

    const enoentError = Object.assign(
      new Error('ENOENT: no such file or directory'),
      {code: 'ENOENT'},
    );
    const socketEaccesError = Object.assign(
      new Error('connect EACCES 127.0.0.1:9222'),
      {code: 'EACCES'},
    );
    assert.strictEqual(
      devToolsActivePortPermissionError(enoentError, '/tmp/profile'),
      undefined,
    );
    assert.strictEqual(
      devToolsActivePortPermissionError(
        new Error(
          'Could not find DevToolsActivePort for chrome at /tmp/profile/DevToolsActivePort',
          {cause: enoentError},
        ),
      ),
      undefined,
    );
    assert.strictEqual(
      devToolsActivePortPermissionError(socketEaccesError),
      undefined,
    );
  });

  it('uses generic file-permission hint on darwin with EACCES', () => {
    sinon.stub(os, 'platform').returns('darwin');
    const eaccesError = Object.assign(new Error('EACCES: permission denied'), {
      code: 'EACCES',
    });
    const puppeteerPermissionError = new Error(
      'Could not read DevToolsActivePort for chrome at /Users/test/DevToolsActivePort: permission denied',
      {cause: eaccesError},
    );
    const formatted = devToolsActivePortPermissionError(
      puppeteerPermissionError,
    );
    assert.ok(formatted);
    assert.strictEqual(
      formatted.message,
      'Could not connect to Chrome: reading DevToolsActivePort was denied by file permissions. Check that the current user can read the Chrome profile directory, then try again.',
    );
    assert.strictEqual(formatted.cause, puppeteerPermissionError);
  });

  it('matches Puppeteer active port errors by message prefix and cause errno code', () => {
    sinon.stub(os, 'platform').returns('darwin');
    const epermError = Object.assign(
      new Error('EPERM: operation not permitted'),
      {code: 'EPERM'},
    );
    const withoutSuffix = new Error(
      'Could not read DevToolsActivePort for chrome at /Users/test/DevToolsActivePort',
      {cause: epermError},
    );
    const formatted = devToolsActivePortPermissionError(withoutSuffix);
    assert.ok(formatted);
    assert.strictEqual(
      formatted.message,
      'Could not connect to Chrome: macOS blocked reading DevToolsActivePort. Grant the host application (such as your terminal or IDE) access to Google Chrome in System Settings > Privacy & Security > Files & Folders, then try again.',
    );
    assert.strictEqual(formatted.cause, withoutSuffix);

    const enoentError = Object.assign(
      new Error('ENOENT: no such file or directory'),
      {code: 'ENOENT'},
    );
    assert.strictEqual(
      devToolsActivePortPermissionError(
        new Error(
          'Could not read DevToolsActivePort for chrome at /Users/test/DevToolsActivePort: permission denied',
          {cause: enoentError},
        ),
      ),
      undefined,
    );
  });
});
