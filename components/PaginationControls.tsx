"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  userId: string;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

function buildHref(userId: string, page: number, pageSize: number): string {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  return `/orders/${userId}?${params.toString()}`;
}

// Google-style window: show first, last, current +/- 1, with ellipsis on gaps.
function pageList(current: number, total: number): Array<number | "..."> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const result: Array<number | "..."> = [];
  result.push(1);
  if (current > 4) result.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) result.push(p);
  if (current < total - 3) result.push("...");
  result.push(total);
  return result;
}

export function PaginationControls({
  userId,
  page,
  pageSize,
  totalPages,
  hasNextPage,
  hasPrevPage,
}: Props) {
  const router = useRouter();
  const [jumpValue, setJumpValue] = useState("");

  function handleJump(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(jumpValue, 10);
    if (!Number.isFinite(n) || n < 1) return;
    const clamped = Math.min(n, totalPages);
    router.push(buildHref(userId, clamped, pageSize));
    setJumpValue("");
  }

  function handlePageSizeChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newSize = parseInt(e.target.value, 10);
    router.push(buildHref(userId, 1, newSize));
  }

  const baseBtn =
    "inline-flex items-center justify-center h-9 min-w-[2.25rem] px-3 rounded-md border border-zinc-300 bg-white text-sm font-medium hover:bg-zinc-50 transition-colors tabular-nums";
  const activeBtn =
    "inline-flex items-center justify-center h-9 min-w-[2.25rem] px-3 rounded-md border border-zinc-900 bg-zinc-900 text-sm font-medium text-white tabular-nums";
  const disabledBtn =
    "inline-flex items-center justify-center h-9 min-w-[2.25rem] px-3 rounded-md border border-zinc-200 bg-zinc-50 text-sm font-medium text-zinc-400 cursor-not-allowed tabular-nums";

  return (
    <div className="flex flex-col gap-3 mt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <label htmlFor="pageSize" className="whitespace-nowrap">
          Rows per page
        </label>
        <select
          id="pageSize"
          value={pageSize}
          onChange={handlePageSizeChange}
          className="h-9 rounded-md border border-zinc-300 bg-white px-2 text-sm focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
        >
          {PAGE_SIZE_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      <nav
        className="flex flex-wrap items-center gap-1"
        aria-label="Pagination"
      >
        {hasPrevPage ? (
          <Link
            href={buildHref(userId, page - 1, pageSize)}
            className={baseBtn}
            aria-label="Previous page"
          >
            Prev
          </Link>
        ) : (
          <span className={disabledBtn} aria-disabled="true">
            Prev
          </span>
        )}

        {pageList(page, totalPages).map((p, i) =>
          p === "..." ? (
            <span
              key={`gap-${i}`}
              className="inline-flex items-center justify-center h-9 min-w-[2.25rem] px-1 text-sm text-zinc-400"
              aria-hidden="true"
            >
              …
            </span>
          ) : p === page ? (
            <span
              key={p}
              className={activeBtn}
              aria-current="page"
              aria-label={`Page ${p}, current page`}
            >
              {p}
            </span>
          ) : (
            <Link
              key={p}
              href={buildHref(userId, p, pageSize)}
              className={baseBtn}
              aria-label={`Page ${p}`}
            >
              {p}
            </Link>
          ),
        )}

        {hasNextPage ? (
          <Link
            href={buildHref(userId, page + 1, pageSize)}
            className={baseBtn}
            aria-label="Next page"
          >
            Next
          </Link>
        ) : (
          <span className={disabledBtn} aria-disabled="true">
            Next
          </span>
        )}
      </nav>

      <form onSubmit={handleJump} className="flex items-center gap-2 text-sm">
        <label htmlFor="jumpPage" className="text-zinc-500 whitespace-nowrap">
          Go to
        </label>
        <input
          id="jumpPage"
          type="number"
          min={1}
          max={totalPages}
          value={jumpValue}
          onChange={(e) => setJumpValue(e.target.value)}
          placeholder={String(page)}
          className="h-9 w-16 rounded-md border border-zinc-300 bg-white px-2 text-sm tabular-nums focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
        />
        <button
          type="submit"
          className="h-9 px-3 rounded-md border border-zinc-300 bg-white text-sm font-medium hover:bg-zinc-50"
        >
          Go
        </button>
      </form>
    </div>
  );
}
