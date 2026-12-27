// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';

// The GitHub mirror has no generated Chromium output. Node 24 can execute
// these TypeScript suites directly if their relative .js imports point to
// the source files. Leave dependencies and existing JS files alone.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      context.parentURL?.startsWith('file:') &&
      specifier.startsWith('.') &&
      specifier.endsWith('.js')
    ) {
      const js = new URL(specifier, context.parentURL);
      const ts = new URL(specifier.slice(0, -3) + '.ts', context.parentURL);
      if (!existsSync(js) && existsSync(ts)) {
        return nextResolve(ts.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});
