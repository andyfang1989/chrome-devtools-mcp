// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface ClickTarget {
  viewport(): {width: number; height: number} | null;
  evaluate(
    fn: () => {width: number; height: number},
  ): Promise<{width: number; height: number}>;
  mouse: {
    click(x: number, y: number, options: {count: number}): Promise<void>;
  };
}

interface ClickPoint {
  x: number;
  y: number;
  dblClick?: boolean;
  screenshotWidth?: number;
  screenshotHeight?: number;
}

export async function dispatchClick(
  page: ClickTarget,
  point: ClickPoint,
): Promise<void> {
  const {screenshotWidth, screenshotHeight, dblClick} = point;
  let {x, y} = point;
  if (screenshotWidth !== undefined || screenshotHeight !== undefined) {
    if (screenshotWidth === undefined || screenshotHeight === undefined) {
      throw new Error('Provide screenshotWidth and screenshotHeight together.');
    }
    if (x < 0 || x > screenshotWidth || y < 0 || y > screenshotHeight) {
      throw new Error(`Point (${x}, ${y}) is outside the screenshot.`);
    }
    // CSS size of the captured area: the emulated viewport, or the window
    // itself when nothing is emulated (the same fallback take_screenshot uses).
    const size =
      page.viewport() ??
      (await page.evaluate(() => ({
        width: window.innerWidth,
        height: window.innerHeight,
      })));
    if (!size.width || !size.height) {
      throw new Error('Screenshot coordinates require a sized viewport.');
    }
    // Clamp so a far-edge point stays on the last addressable pixel rather
    // than rounding to `size.width`/`size.height`, one past the viewport.
    x = Math.min(
      size.width - 1,
      Math.round((x / screenshotWidth) * size.width),
    );
    y = Math.min(
      size.height - 1,
      Math.round((y / screenshotHeight) * size.height),
    );
  }
  await page.mouse.click(x, y, {count: dblClick ? 2 : 1});
}
