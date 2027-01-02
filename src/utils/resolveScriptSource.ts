// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

import {pathToFileURL} from 'node:url';

export async function resolveScriptSource(
  inlineSource: string | undefined,
  sourcePath: string | undefined,
  context: {loadResource(url: string): Promise<string>},
): Promise<string> {
  if (inlineSource !== undefined) {
    if (sourcePath !== undefined) {
      throw new Error('Specify exactly one of function or sourcePath.');
    }
    return inlineSource;
  }
  if (sourcePath === undefined) {
    throw new Error('Specify exactly one of function or sourcePath.');
  }

  const resourceUrl = sourcePath.startsWith('file:')
    ? sourcePath
    : pathToFileURL(sourcePath).href;
  try {
    return await context.loadResource(resourceUrl);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Unable to read script source from ${sourcePath}: ${errorMessage}`,
      {cause: error},
    );
  }
}
