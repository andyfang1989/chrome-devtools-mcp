// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {snapshot} from 'node:test';

// Upstream tests normally run from generated .js files. Read the same
// snapshot fixtures when running these suites directly from TypeScript.
snapshot.setResolveSnapshotPath(path =>
  path ? path.replace(/\.ts$/, '.js.snapshot') : '',
);

const schemaFiles = new Set([
  new URL('../src/utils/screenshotQuality.ts', import.meta.url).href,
  new URL('../src/utils/bytes.ts', import.meta.url).href,
  new URL('../src/utils/zod.ts', import.meta.url).href,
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
