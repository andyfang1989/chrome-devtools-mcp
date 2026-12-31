// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface Viewport {
  width: number;
  height: number;
}

interface ClickTarget {
  viewport(): Viewport | null;
  evaluate(read: () => Viewport | null): Promise<Viewport | null>;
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

  // Native Chrome windows have no configured Puppeteer viewport. The input and
  // the viewport are both in CSS pixels, so compare them directly. If the probe
  // fails (e.g. the execution context was torn down mid-navigation) fall back to
  // the non-negative check and still dispatch, matching the previous behavior.
  const viewport =
    page.viewport() ??
    (await page
      .evaluate(() => {
        const {innerWidth, innerHeight} = window;
        if (!innerWidth || !innerHeight) {
          return null;
        }
        return {width: innerWidth, height: innerHeight};
      })
      .catch(() => null));
  if (viewport && (x >= viewport.width || y >= viewport.height)) {
    throw new Error(`Click at (${x}, ${y}) is outside the viewport.`);
  }
  await page.mouse.click(x, y, {count: dblClick ? 2 : 1});
}
