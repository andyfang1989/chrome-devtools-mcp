// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';

// The mirror does not include Chromium's generated JS. Node 24 can load
// these test suites from source, with the server's own Zod re-export.
const schemaFiles = new Set([
  new URL('../src/utils/clickCoordinates.ts', import.meta.url).href,
  new URL('../tests/utils/clickCoordinates.test.ts', import.meta.url).href,
]);
const bundle = new URL('../src/third_party/index.js', import.meta.url).href;
const zod = new URL('./practiceZod.ts', import.meta.url).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    const parent = context.parentURL;
    if (
      parent?.startsWith('file:') &&
      specifier.startsWith('.') &&
      specifier.endsWith('.js')
    ) {
      const js = new URL(specifier, parent);
      if (js.href === bundle && schemaFiles.has(parent)) {
        return nextResolve(zod, context);
      }
      const ts = new URL(specifier.slice(0, -3) + '.ts', parent);
      if (!existsSync(js) && existsSync(ts)) {
        return nextResolve(ts.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});
