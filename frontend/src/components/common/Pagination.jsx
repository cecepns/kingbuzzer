import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  limit = 10,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 25, 50, 100],
}) {
  if (totalItems === 0 && totalPages <= 1) return null;

  const getPageNumbers = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];
    let l;

    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
        range.push(i);
      }
    }

    for (const i of range) {
      if (l) {
        if (i - l === 2) {
          rangeWithDots.push(l + 1);
        } else if (i - l !== 1) {
          rangeWithDots.push('...');
        }
      }
      rangeWithDots.push(i);
      l = i;
    }

    return rangeWithDots;
  };

  const startItem = (currentPage - 1) * limit + 1;
  const endItem = Math.min(currentPage * limit, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-4 text-xs sm:text-sm text-slate-600 border-t-2 border-slate-900 bg-[#FFFDF7]">
      {/* Left: Entries info & limit select */}
      <div className="flex items-center gap-4">
        <span>
          Menampilkan <span className="font-extrabold text-slate-900">{totalItems > 0 ? startItem : 0}</span> -{' '}
          <span className="font-extrabold text-slate-900">{endItem}</span> dari{' '}
          <span className="font-extrabold text-slate-900">{totalItems.toLocaleString('id-ID')}</span> data
        </span>

        {onLimitChange && (
          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="limit-select" className="text-slate-600 font-semibold hidden sm:inline">Per halaman:</label>
            <select
              id="limit-select"
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="bg-white border-2 border-slate-900 text-slate-900 font-bold rounded-lg px-2.5 py-1 text-xs focus:ring-2 focus:ring-violet-500 focus:outline-none cursor-pointer"
            >
              {limitOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right: Pagination Navigation */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-slate-900 bg-white hover:bg-amber-100 text-slate-900 disabled:opacity-40 disabled:hover:bg-white transition-colors cursor-pointer disabled:cursor-not-allowed"
          title="Halaman Sebelumnya"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        <div className="flex items-center gap-1">
          {getPageNumbers().map((p, idx) => {
            if (p === '...') {
              return (
                <span key={`dots-${idx}`} className="px-2 py-1 text-slate-500 font-bold text-xs">
                  ...
                </span>
              );
            }
            const isActive = p === currentPage;
            return (
              <button
                key={`page-${p}`}
                type="button"
                onClick={() => onPageChange(p)}
                className={`min-w-8 h-8 flex items-center justify-center text-xs font-extrabold rounded-lg border-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                    : 'bg-white text-slate-700 border-transparent hover:border-slate-900 hover:bg-amber-100'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-slate-900 bg-white hover:bg-amber-100 text-slate-900 disabled:opacity-40 disabled:hover:bg-white transition-colors cursor-pointer disabled:cursor-not-allowed"
          title="Halaman Selanjutnya"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
