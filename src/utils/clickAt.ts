// Copyright 2027 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.

interface ClickTarget {
  viewport(): {width: number; height: number} | null;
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
    if (x < 0 || x >= screenshotWidth || y < 0 || y >= screenshotHeight) {
      throw new Error(`Point (${x}, ${y}) is outside the screenshot.`);
    }
    const viewport = page.viewport();
    if (!viewport || !viewport.width || !viewport.height) {
      throw new Error('Screenshot coordinates require a configured viewport.');
    }
    x = Math.round((x / screenshotWidth) * viewport.width);
    y = Math.round((y / screenshotHeight) * viewport.height);
  }
  await page.mouse.click(x, y, {count: dblClick ? 2 : 1});
}
