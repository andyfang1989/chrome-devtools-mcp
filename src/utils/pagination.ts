/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {PaginationOptions} from '../types.js';

export interface PaginationResult<Item> {
  items: readonly Item[];
  currentPage: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  startIndex: number;
  endIndex: number;
  invalidPage: boolean;
}

const DEFAULT_PAGE_SIZE = 20;

/**
 * Returns one page of `items`. Without options, the only page holds every
 * item; with only `pageIdx`, pages hold {@link DEFAULT_PAGE_SIZE} items. A
 * page index outside the available pages falls back to the first page and
 * sets `invalidPage`.
 */
export function paginate<Item>(
  items: readonly Item[],
  options: PaginationOptions = {},
): PaginationResult<Item> {
  const total = items.length;
  const paginated =
    options.pageSize !== undefined || options.pageIdx !== undefined;
  const pageSize = paginated ? (options.pageSize ?? DEFAULT_PAGE_SIZE) : total;
  // There is always at least one page, even when `items` is empty, so an empty
  // result reads as "Page 1 of 1" and is never flagged as an invalid page.
  const totalPages = Math.max(1, pageSize > 0 ? Math.ceil(total / pageSize) : 0);
  const requestedPage = options.pageIdx ?? 0;
  const invalidPage = requestedPage < 0 || requestedPage >= totalPages;
  const currentPage = invalidPage ? 0 : requestedPage;

  const startIndex = currentPage * pageSize;
  const pageItems = items.slice(startIndex, startIndex + pageSize);

  return {
    items: pageItems,
    currentPage,
    totalPages,
    hasNextPage: currentPage < totalPages - 1,
    hasPreviousPage: currentPage > 0,
    startIndex,
    endIndex: startIndex + pageItems.length,
    invalidPage,
  };
}
