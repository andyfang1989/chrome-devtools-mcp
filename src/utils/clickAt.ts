// Copyright 2026 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface Viewport {
  width: number;
  height: number;
  deviceScaleFactor?: number;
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

  // Native Chrome windows have no configured Puppeteer viewport.
  const viewport =
    page.viewport() ??
    (await page.evaluate(() => {
      const {innerWidth, innerHeight, devicePixelRatio} = window;
      if (!innerWidth || !innerHeight) {
        return null;
      }
      return {
        width: innerWidth,
        height: innerHeight,
        deviceScaleFactor: devicePixelRatio,
      };
    }));
  if (viewport) {
    const scale = viewport.deviceScaleFactor || 1;
    if (x >= viewport.width * scale || y >= viewport.height * scale) {
      throw new Error(`Click at (${x}, ${y}) is outside the viewport.`);
    }
  }
  await page.mouse.click(x, y, {count: dblClick ? 2 : 1});
}
