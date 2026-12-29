// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface ClickTarget {
  viewport(): {width: number; height: number} | null;
  mouse: {
    click(x: number, y: number, options: {count: number}): Promise<void>;
  };
}

export async function dispatchClick(
  page: ClickTarget,
  {x, y, dblClick}: {x: number; y: number; dblClick?: boolean},
): Promise<void> {
  if (x < 0 || y < 0) {
    throw new Error(
      `Click coordinates must be non-negative, got (${x}, ${y}).`,
    );
  }
  const viewport = page.viewport();
  if (viewport && (x > viewport.width || y > viewport.height)) {
    throw new Error(
      `Click at (${x}, ${y}) is outside the ${viewport.width}x${viewport.height} viewport.`,
    );
  }
  await page.mouse.click(x, y, {count: dblClick ? 2 : 1});
}
