"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationFooterProps {
  currentPage: number;
  totalPages: number;
  startItem: number;
  endItem: number;
  totalItems: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
}

export function PaginationFooter({
  currentPage,
  totalPages,
  startItem,
  endItem,
  totalItems,
  itemLabel,
  onPageChange,
}: PaginationFooterProps) {
  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-purple-100/80 bg-white px-4 py-3 shadow-sm sm:flex-row">
      <p className="text-xs font-medium text-[#475569]">
        {totalItems === 0
          ? `Showing 0 ${itemLabel}`
          : `Showing ${startItem}–${endItem} of ${totalItems} ${itemLabel}`}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#14092A] transition-colors hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Previous</span>
        </button>

        {pages.map((page) => {
          const isActive = page === currentPage;
          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={isActive ? "page" : undefined}
              className={`min-w-[32px] rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
                isActive
                  ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] text-white shadow-sm shadow-purple-600/20"
                  : "border border-purple-200 bg-white text-[#475569] hover:bg-purple-50 hover:text-[#14092A]"
              }`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#14092A] transition-colors hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
