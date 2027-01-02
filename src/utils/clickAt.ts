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
}

export async function dispatchClick(
  page: ClickTarget,
  point: ClickPoint,
): Promise<void> {
  const {x, y, dblClick} = point;
  await page.mouse.click(x, y, {count: dblClick ? 2 : 1});
}
