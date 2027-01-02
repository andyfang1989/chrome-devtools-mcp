// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';

// The DevTools build emits JavaScript for relative .js imports. When running
// directly from source, let Node load a matching TypeScript file instead.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const parent = context.parentURL;
    if (
      parent?.startsWith('file:') &&
      specifier.startsWith('.') &&
      specifier.endsWith('.js')
    ) {
      const js = new URL(specifier, parent);
      const ts = new URL(specifier.slice(0, -3) + '.ts', parent);
      if (!existsSync(js) && existsSync(ts)) {
        return nextResolve(ts.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});
